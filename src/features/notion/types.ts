import type { QueryDataSourceResponse } from '@notionhq/client';

export type DatabaseRow = QueryDataSourceResponse['results'][number];

export interface NotionReadOptions {
    watchlistDataSourceId: string;
    breakoutsDataSourceId: string;
    monitoringWindowHours: number;
}
