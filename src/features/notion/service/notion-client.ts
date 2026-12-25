import { Client, isFullPage, iterateAllDataSourceRows, type ClientOptions } from '@notionhq/client';
import type { Creator } from '../../../shared/types/creator.js';
import type { DatabaseRow } from '../types/types.js';

const WATCHLIST_DATA_SOURCE_ID = '44127415-4027-805b-8896-000bb117a9b3';

export interface NotionApiClient {
    fetchCreators(): Promise<Creator[]>;
}

export class NotionClient implements NotionApiClient {
    private readonly client: Client;

    constructor(options: ClientOptions) {
        this.client = new Client(options);
    }

    async fetchCreators(): Promise<Creator[]> {
        const rows = iterateAllDataSourceRows(this.client, {
            data_source_id: WATCHLIST_DATA_SOURCE_ID,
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

    private readonly mapRowToCreator = (row: DatabaseRow): Creator | undefined => {
        if (!isFullPage(row)) {
            return undefined;
        }

        const title = row.properties.username;
        const url = row.properties.url;
        if (title?.type !== 'title' || url?.type !== 'url') {
            const error = new Error('Expected the watchlist to have a title column named "username" and a URL column named "url".');
            console.error(error.message, { rowId: row.id });
            throw error;
        }

        const username = title.title.map(part => part.plain_text).join('').trim();
        const profileUrl = url.url?.trim();
        if (!username || !profileUrl) {
            return undefined;
        }

        return { username, profileUrl };
    };
}
