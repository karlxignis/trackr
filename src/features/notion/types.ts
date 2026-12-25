import type { QueryDataSourceResponse } from '@notionhq/client';

export type DatabaseRow = QueryDataSourceResponse['results'][number]