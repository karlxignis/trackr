import type { QueryDataSourceResponse } from '@notionhq/client';

export type DatabaseRow = QueryDataSourceResponse['results'][number];

export interface RegisteredBreakoutVideo {
    notionPageId: string;
    notionPageUrl: string;
}

export interface NotionReadOptions {
    watchlistDataSourceId: string;
    breakoutsDataSourceId: string;
    monitoringWindowHours: number;
}
