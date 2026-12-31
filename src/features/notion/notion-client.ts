import { Client, isFullPage, iterateAllDataSourceRows } from '@notionhq/client';
import { getMonitoringWindow } from '../../shared/monitoring-window.js';
import type { Creator } from '../../shared/types/creator.js';
import type { BreakoutVideoRegistration } from '../breakout/breakout-registration-service.js';
import type { BreakoutVideoNotification } from '../breakout/notification.js';
import type { NotionClientOptions } from './notion-client-options.js';
import type { DatabaseRow, NotionReadOptions, RegisteredBreakoutVideo } from './types.js';

export interface NotionApiClient {
    fetchWatchlist(): Promise<Creator[]>;
    fetchBreakouts(until?: Date, includeOlderVideos?: boolean): Promise<Set<string>>;
    fetchFirstBreakoutVideo(): Promise<BreakoutVideoNotification | undefined>;
    registerBreakoutVideo(registration: BreakoutVideoRegistration): Promise<RegisteredBreakoutVideo | undefined>;
    markBreakoutVideoNotified(notionPageId: string, notifiedAt: Date): Promise<void>;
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

    async fetchFirstBreakoutVideo(): Promise<BreakoutVideoNotification | undefined> {
        const { results: [row] } = await this.client.dataSources.query({
            data_source_id: this.readOptions.breakoutsDataSourceId,
            page_size: 1,
            filter_properties: ['url', 'creator', 'published_at', 'views', 'median_views'],
        });

        return row ? this.mapRowToBreakoutVideoNotification(row) : undefined;
    }

    async registerBreakoutVideo(
        { post, creatorPageId, detectedAt, medianViews }: BreakoutVideoRegistration,
    ): Promise<RegisteredBreakoutVideo | undefined> {
        try {
            const page = await this.client.pages.create({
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

            const notionPageUrl = isFullPage(page)
                ? page.url
                : `https://app.notion.com/p/${page.id.replaceAll('-', '')}`;
            return { notionPageId: page.id, notionPageUrl };
        } catch (error) {
            console.warn('Could not register breakout video in Notion.', {
                videoId: post.awemeId,
                creatorPageId,
                reason: error instanceof Error ? error.message : String(error),
            });
            return undefined;
        }
    }

    async markBreakoutVideoNotified(notionPageId: string, notifiedAt: Date): Promise<void> {
        await this.client.pages.update({
            page_id: notionPageId,
            properties: { notified_at: { date: { start: notifiedAt.toISOString() } } },
        });
    }

    async markCreatorRegistered(creatorPageId: string): Promise<void> {
        await this.client.pages.update({
            page_id: creatorPageId,
            properties: { registered: { checkbox: true } },
        });
    }

    private readonly getTimeWindow = (until: Date): { begin: Date; end: Date } =>
        getMonitoringWindow(until, this.readOptions.monitoringWindowHours);

    private readonly mapRowToBreakoutVideoNotification = async (row: DatabaseRow): Promise<BreakoutVideoNotification> => {
        if (!isFullPage(row)) {
            throw new Error(`Notion did not return properties for breakout video page ${row.id}.`);
        }

        const { properties } = row;
        const url = properties.url?.type === 'url' ? properties.url.url?.trim() : undefined;
        const views = properties.views?.type === 'number' ? properties.views.number : null;
        const medianViews = properties.median_views?.type === 'number' ? properties.median_views.number : null;
        const publishedAtValue = properties.published_at?.type === 'date' ? properties.published_at.date?.start : undefined;
        const publishedAt = new Date(publishedAtValue ?? '');

        if (!url || !row.url || !Number.isFinite(publishedAt.getTime())) {
            throw new Error(`Breakout video page ${row.id} is missing a video URL, a Notion URL, or a valid publication date.`);
        }
        if (views === null || !Number.isFinite(views) || views < 0
            || medianViews === null || !Number.isFinite(medianViews) || medianViews <= 0) {
            throw new Error(`Breakout video page ${row.id} is missing valid views or baseline median views.`);
        }

        let username = /^https?:\/\/(?:[\w.-]+\.)?tiktok\.com\/@([\w.]+)\//i.exec(url)?.[1];
        const creatorPageId = properties.creator?.type === 'relation' ? properties.creator.relation[0]?.id : undefined;
        if (!username && creatorPageId) {
            const creator = await this.client.pages.retrieve({ page_id: creatorPageId });
            username = this.mapRowToCreator(creator)?.username;
        }
        if (!username) {
            throw new Error(`Could not find a creator username for breakout video page ${row.id}.`);
        }

        return { username, post: { url, publishedAt, views }, medianViews, notionPageUrl: row.url };
    };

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
