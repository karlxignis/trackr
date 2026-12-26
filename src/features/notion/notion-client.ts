import { Client, isFullPage, iterateAllDataSourceRows } from '@notionhq/client';
import { getMonitoringWindow } from '../../shared/monitoring-window.js';
import type { Creator } from '../../shared/types/creator.js';
import type { NotionClientOptions } from './notion-client-options.js';
import type { DatabaseRow, NotionReadOptions } from './types.js';

export interface NotionApiClient {
    fetchWatchlist(): Promise<Creator[]>;
    fetchOutliers(until?: Date): Promise<Set<string>>;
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
            filter_properties: ['username', 'url'],
        });

        const creators: Creator[] = [];
        for await (const row of rows) {
            const creator = this.mapRowToCreator(row);
            if (creator) {
                console.log('Retrieved creator:', creator);
                creators.push(creator);
            }
        }

        return creators;
    }

    async fetchOutliers(until = new Date()): Promise<Set<string>> {
        const { begin, end } = this.getTimeWindow(until);
        const rows = iterateAllDataSourceRows(this.client, {
            data_source_id: this.readOptions.outliersDataSourceId,
            result_type: 'page',
            filter_properties: ['video_id'],
            filter: {
                and: [
                    { property: 'published_at', date: { after: begin.toISOString() } },
                    { property: 'published_at', date: { on_or_before: end.toISOString() } },
                ],
            },
        });

        const videoIds = new Set<string>();
        for await (const row of rows) {
            const videoId = this.mapRowToVideoId(row);
            if (videoId) {
                videoIds.add(videoId);
            }
        }

        return videoIds;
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

        return { notionPageId: row.id, username, profileUrl };
    };

    private readonly mapRowToVideoId = (row: DatabaseRow): string | undefined => {
        if (!isFullPage(row)) {
            console.warn('Skipping outlier row because its page properties are unavailable.', { rowId: row.id });
            return undefined;
        }

        const title = row.properties.video_id;
        if (title?.type !== 'title') {
            console.warn('Skipping outlier row with a missing or invalid video_id column.', { rowId: row.id });
            return undefined;
        }

        const videoId = title.title.map(part => part.plain_text).join('').trim();
        if (!videoId) {
            console.warn('Skipping outlier row with a blank video_id.', { rowId: row.id });
            return undefined;
        }

        return videoId;
    };
}
