import { Client, isFullPage, iterateAllDataSourceRows, type ClientOptions } from '@notionhq/client';
import type { Creator } from '../../shared/types/creator.js';
import type { DatabaseRow, NotionReadOptions } from './types.js';

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

export interface NotionApiClient {
    fetchWatchlist(): Promise<Creator[]>;
    fetchOutliers(): Promise<Set<string>>;
}

export class NotionClient implements NotionApiClient {
    private readonly client: Client;

    constructor(options: ClientOptions, private readonly readOptions: NotionReadOptions) {
        this.client = new Client(options);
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

    async fetchOutliers(): Promise<Set<string>> {
        const { begin, end } = this.getTimeWindow();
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

    private readonly getTimeWindow = (): { begin: Date; end: Date } => {
        const end = new Date();
        const windowMilliseconds = this.readOptions.monitoringWindowHours * MILLISECONDS_PER_HOUR;
        const begin = new Date(end.getTime() - windowMilliseconds);
        return { begin, end };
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
