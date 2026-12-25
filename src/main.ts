import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { NotionClient } from './features/notion/service/notion-client.js';


if (existsSync('.env')) {
    loadEnvFile();
}

const token = process.env.NOTION_TOKEN;
if (!token) {
    console.error('Could not retrieve Notion Token')
    throw new Error('Set NOTION_TOKEN in the environment or .env.');
}

const notion = new NotionClient({ auth: token, notionVersion: '2026-12-01' });
await notion.fetchCreators();
