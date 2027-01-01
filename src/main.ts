import { loadSandboxMode } from './cli.js';
import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { TelegramClient } from './features/telegram/telegram-client.js';
import { Trackr } from './features/trackr.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';

const sandbox = loadSandboxMode();
const { tregOptions, notionOptions, breakoutDetectionOptions, telegramOptions } = loadTrackrOptions(sandbox);
const getTelegram = () => telegramOptions ? new TelegramClient(telegramOptions) : undefined;
const trackr = new Trackr(
    new NotionClient(notionOptions),
    new TikHubClient(tregOptions),
    new CreatorBreakoutService(breakoutDetectionOptions),
    getTelegram(),
);
await trackr.monitorWatchlist(sandbox);
