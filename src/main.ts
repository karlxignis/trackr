import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';
import type { CreatorPosts } from './shared/types/post.js';

const [mode, ...extraArgs] = process.argv.slice(2);
if (extraArgs.length > 0 || (mode !== undefined && mode !== 'sandbox')) {
    throw new Error('Usage: npm start or npm run sandbox');
}

const sandbox = mode === 'sandbox';

if (sandbox) {
    console.log('Sandbox mode enabled. Running detection only.');
}

const { tregOptions, notionOptions, breakoutDetectionOptions } = loadTrackrOptions();
const notionClient = new NotionClient(notionOptions);
const tregClient = new TikHubClient(tregOptions);
const breakoutService = new CreatorBreakoutService(breakoutDetectionOptions);
const until = new Date();
const [watchlist, registeredBreakoutIds] = await Promise.all([
    notionClient.fetchWatchlist(),
    notionClient.fetchBreakouts(until),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredBreakoutIds.size} registered breakout video IDs.`);

for (const { username, notionPageId } of watchlist) {
    const creatorPosts: CreatorPosts = await tregClient.fetchCreatorPosts(username);
    const breakoutVideos = breakoutService.searchForBreakoutVideos(creatorPosts, registeredBreakoutIds, until);
    if (sandbox) {
        continue;
    }

    const registrations = breakoutService.createBreakoutRegistrations(creatorPosts, breakoutVideos, notionPageId);
    const savedBreakoutIds = await notionClient.registerBreakoutVideos(registrations);
    savedBreakoutIds.forEach((id) => registeredBreakoutIds.add(id));
}
