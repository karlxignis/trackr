import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import type { ClientOptions } from '@notionhq/client';
import { loadMonitoringWindowHours } from '../../shared/monitoring-window.js';
import type { NotionReadOptions } from './types.js';

export interface NotionClientOptions {
    clientOptions: ClientOptions;
    readOptions: NotionReadOptions;
}

export const loadsNotionClientOptions = (): NotionClientOptions => {
    if (existsSync('.env')) {
        loadEnvFile();
    }

    const token = process.env.NOTION_TOKEN;
    if (!token) {
        console.error('Could not retrieve Notion Token');
        throw new Error('Set NOTION_TOKEN in the environment or .env.');
    }

    const watchlistDataSourceId = process.env.NOTION_WATCHLIST_DATA_SOURCE_ID?.trim();
    if (!watchlistDataSourceId) {
        throw new Error('Set NOTION_WATCHLIST_DATA_SOURCE_ID in the environment or .env.');
    }

    const breakoutsDataSourceId = process.env.NOTION_BREAKOUTS_DATA_SOURCE_ID?.trim();
    if (!breakoutsDataSourceId) {
        throw new Error('Set NOTION_BREAKOUTS_DATA_SOURCE_ID in the environment or .env.');
    }

    return {
        clientOptions: { auth: token, notionVersion: '2026-12-01' },
        readOptions: { watchlistDataSourceId, breakoutsDataSourceId, monitoringWindowHours: loadMonitoringWindowHours() },
    };
};
