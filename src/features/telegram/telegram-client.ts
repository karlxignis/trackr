import type { TelegramClientOptions } from './telegram-client-options.js';

export interface TelegramApiClient {
    sendMessage(text: string): Promise<void>;
}

export class TelegramClient implements TelegramApiClient {
    constructor(private readonly options: TelegramClientOptions) {}

    async sendMessage(text: string): Promise<void> {
        const { botToken, chatId } = this.options;
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text }),
            signal: AbortSignal.timeout(30_000),
        }).catch(() => {
            throw new Error('Could not reach Telegram to send the message.');
        });

        if (!response.ok) {
            throw new Error(`Telegram sendMessage request failed with HTTP ${response.status}.`);
        }

        const result = await response.json().catch(() => {
            throw new Error('Telegram returned an unreadable sendMessage response.');
        }) as { ok?: boolean } | null;

        if (result?.ok !== true) {
            throw new Error('Telegram did not confirm the message was sent.');
        }
    }
}
