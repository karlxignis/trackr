import type { QueryDataSourceResponse } from '@notionhq/client';
import type { Post } from '../../shared/types/post.js';

export type DatabaseRow = QueryDataSourceResponse['results'][number];

export interface NotionReadOptions {
    watchlistDataSourceId: string;
    breakoutsDataSourceId: string;
    monitoringWindowHours: number;
}

export interface BreakoutVideoRegistration {
    post: Post;
    creatorPageId: string;
    detectedAt: Date;
    medianViews: number;
}
