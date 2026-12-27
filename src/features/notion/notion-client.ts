import { Client, isFullPage, iterateAllDataSourceRows } from '@notionhq/client';
import { getMonitoringWindow } from '../../shared/monitoring-window.js';
import type { Creator } from '../../shared/types/creator.js';
import type { BreakoutVideoRegistration } from '../breakout/breakout-registration-service.js';
import type { NotionClientOptions } from './notion-client-options.js';
import type { DatabaseRow, NotionReadOptions } from './types.js';

export interface NotionApiClient {
    fetchWatchlist(): Promise<Creator[]>;
    fetchBreakouts(until?: Date, includeOlderVideos?: boolean): Promise<Set<string>>;
    registerBreakoutVideos(registrations: readonly BreakoutVideoRegistration[]): Promise<Set<string>>;
    markCreatorRegistered(creatorPageId: string): Promise<void>;
}

export class NotionClient implements NotionApiClient {
    private readonly client: Client;
    private readonly readOptions: NotionReadOptions;

    constructor({ clientOptions, readOptions }: NotionClientOptions) {
        this.client = new Client(clientOptions);
        this.readOptions = readOptions;
    }

    async fetchWatchlist(): Promise<Creator[]> {
        const rows = iterateAllDataSourceRows(this.client, {
            data_source_id: this.readOptions.watchlistDataSourceId,
            result_type: 'page',
            filter_properties: ['username', 'url', 'registered'],
        });

        const creators: Creator[] = [];
        for await (const row of rows) {
            const creator = this.mapRowToCreator(row);
            if (creator) {
                creators.push(creator);
            }
        }

        return creators;
    }

    async fetchBreakouts(until = new Date(), includeOlderVideos = false): Promise<Set<string>> {
        const timeWindow = includeOlderVideos ? undefined : this.getTimeWindow(until);
        const rows = iterateAllDataSourceRows(this.client, {
            data_source_id: this.readOptions.breakoutsDataSourceId,
            result_type: 'page',
            filter_properties: ['video_id'],
            ...(timeWindow && {
                filter: {
                    and: [
                        { property: 'published_at', date: { after: timeWindow.begin.toISOString() } },
                        { property: 'published_at', date: { on_or_before: timeWindow.end.toISOString() } },
                    ],
                },
            }),
        });

        const videoIds = new Set<string>();
        for await (const row of rows) {
            const videoId = this.mapRowToBreakoutVideoId(row);
            if (videoId) {
                videoIds.add(videoId);
            }
        }

        return videoIds;
    }

    async registerBreakoutVideos(registrations: readonly BreakoutVideoRegistration[]): Promise<Set<string>> {
        const registeredIds = new Set<string>();
        for (const { post, creatorPageId, detectedAt, medianViews } of registrations) {
            if (registeredIds.has(post.awemeId)) {
                continue;
            }

            try {
                await this.client.pages.create({
                    parent: { type: 'data_source_id', data_source_id: this.readOptions.breakoutsDataSourceId },
                    properties: {
                        video_id: { title: [{ type: 'text', text: { content: post.awemeId } }] },
                        url: { url: post.url },
                        creator: { relation: [{ id: creatorPageId }] },
                        published_at: { date: { start: post.publishedAt.toISOString() } },
                        detected_at: { date: { start: detectedAt.toISOString() } },
                        views: { number: post.views },
                        median_views: { number: medianViews },
                    },
                });
                registeredIds.add(post.awemeId);
            } catch (error) {
                console.warn('Could not register breakout video in Notion.', {
                    videoId: post.awemeId,
                    creatorPageId,
                    reason: error instanceof Error ? error.message : String(error),
                });
            }
        }

        return registeredIds;
    }

    async markCreatorRegistered(creatorPageId: string): Promise<void> {
        await this.client.pages.update({
            page_id: creatorPageId,
            properties: { registered: { checkbox: true } },
        });
    }

    private readonly getTimeWindow = (until: Date): { begin: Date; end: Date } =>
        getMonitoringWindow(until, this.readOptions.monitoringWindowHours);

    private readonly mapRowToCreator = (row: DatabaseRow): Creator | undefined => {
        if (!isFullPage(row)) {
            console.warn('Skipping watchlist row because its page properties are unavailable.', { rowId: row.id });
            return undefined;
        }

        const title = row.properties.username;
        const url = row.properties.url;
        if (title?.type !== 'title' || url?.type !== 'url') {
            console.warn('Skipping watchlist row with a missing or invalid username or url column.', { rowId: row.id });
            return undefined;
        }

        const username = title.title.map(part => part.plain_text).join('').trim();
        const profileUrl = url.url?.trim();
        if (!username || !profileUrl) {
            console.warn('Skipping watchlist row with a blank username or URL.', { rowId: row.id });
            return undefined;
        }

        const registered = row.properties.registered;
        return {
            notionPageId: row.id,
            username,
            profileUrl,
            registered: registered?.type === 'checkbox' && registered.checkbox,
        };
    };

    private readonly mapRowToBreakoutVideoId = (row: DatabaseRow): string | undefined => {
        if (!isFullPage(row)) {
            console.warn('Skipping breakout video row because its page properties are unavailable.', { rowId: row.id });
            return undefined;
        }

        const title = row.properties.video_id;
        if (title?.type !== 'title') {
            console.warn('Skipping breakout video row with a missing or invalid video_id column.', { rowId: row.id });
            return undefined;
        }

        const videoId = title.title.map(part => part.plain_text).join('').trim();
        if (!videoId) {
            console.warn('Skipping breakout video row with a blank video_id.', { rowId: row.id });
            return undefined;
        }

        return videoId;
    };
}
