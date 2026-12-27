import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { CreatorMonitor } from './features/creator-monitor.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';

const [mode, ...extraArgs] = process.argv.slice(2);
if (extraArgs.length > 0 || (mode !== undefined && mode !== 'sandbox')) {
    throw new Error('Usage: npm start or npm run sandbox');
}

const sandbox = mode === 'sandbox';

if (sandbox) {
    console.log('Sandbox mode enabled. Running detection only.');
}

const { tregOptions, notionOptions, breakoutDetectionOptions } = loadTrackrOptions();
const creatorMonitor = new CreatorMonitor(
    new NotionClient(notionOptions),
    new TikHubClient(tregOptions),
    new CreatorBreakoutService(breakoutDetectionOptions),
);
await creatorMonitor.monitorWatchlist(sandbox);
