import { loadSandboxMode } from './cli.js';
import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { CreatorMonitor } from './features/creator-monitor.js';
import { TelegramClient } from './features/telegram/telegram-client.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';

const sandbox = loadSandboxMode();
const { tregOptions, notionOptions, breakoutDetectionOptions, telegramOptions } = loadTrackrOptions(sandbox);
const creatorMonitor = new CreatorMonitor(
    new NotionClient(notionOptions),
    new TikHubClient(tregOptions),
    new CreatorBreakoutService(breakoutDetectionOptions),
    telegramOptions ? new TelegramClient(telegramOptions) : undefined,
);
await creatorMonitor.monitorWatchlist(sandbox);
