import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

export interface TregClientOptions {
    apiKey: string;
    maxPostCount: number;
}

export const loadTregClientOptions = (): TregClientOptions => {
    if (existsSync('.env')) {
        loadEnvFile();
    }

    const apiKey = process.env.TREG_API_KEY?.trim();
    if (!apiKey) {
        throw new Error('Set TREG_API_KEY in the environment or .env.');
    }

    return { apiKey, maxPostCount: Number(process.env.MAX_POST_COUNT ?? 30) };
};
