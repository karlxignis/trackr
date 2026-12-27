import { loadSandboxMode } from './cli.js';
import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { CreatorMonitor } from './features/creator-monitor.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';

const sandbox = loadSandboxMode();
const { tregOptions, notionOptions, breakoutDetectionOptions } = loadTrackrOptions();
const creatorMonitor = new CreatorMonitor(
    new NotionClient(notionOptions),
    new TikHubClient(tregOptions),
    new CreatorBreakoutService(breakoutDetectionOptions),
);
await creatorMonitor.monitorWatchlist(sandbox);
