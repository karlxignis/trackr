import type { QueryDataSourceResponse } from '@notionhq/client';

export type DatabaseRow = QueryDataSourceResponse['results'][number];

export interface NotionReadOptions {
    watchlistDataSourceId: string;
    outliersDataSourceId: string;
    monitoringWindowHours: number;
}
