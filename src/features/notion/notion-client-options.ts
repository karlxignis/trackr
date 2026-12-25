import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import type { ClientOptions } from '@notionhq/client';

export const loadsClientOptions = (): ClientOptions => {
    if (existsSync('.env')) {
        loadEnvFile();
    }

    const token = process.env.NOTION_TOKEN;
    if (!token) {
        console.error('Could not retrieve Notion Token');
        throw new Error('Set NOTION_TOKEN in the environment or .env.');
    }

    return { auth: token, notionVersion: '2026-12-01' };
};
