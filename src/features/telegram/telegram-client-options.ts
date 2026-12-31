import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

export interface TelegramClientOptions {
    botToken: string;
    chatId: string;
}

export const loadTelegramOptions = (): TelegramClientOptions => {
    if (existsSync('.env')) {
        loadEnvFile();
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!botToken) {
        throw new Error('Set TELEGRAM_BOT_TOKEN in the environment or .env.');
    }

    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
    if (!chatId) {
        throw new Error('Set TELEGRAM_CHAT_ID in the environment or .env.');
    }

    return { botToken, chatId };
};
