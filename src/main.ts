import { NotionClient } from './features/notion/notion-client.js';
import { CreatorBreakoutService } from './features/breakout-service.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';
import type { CreatorPosts } from './shared/types/post.js';

const { tregOptions, notionOptions, breakoutDetectionOptions } = loadTrackrOptions();
const notionClient = new NotionClient(notionOptions);
const tregClient = new TikHubClient(tregOptions);
const breakoutService = new CreatorBreakoutService(breakoutDetectionOptions);
const [watchlist, registeredBreakoutIds] = await Promise.all([
    notionClient.fetchWatchlist(),
    notionClient.fetchBreakouts(),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredBreakoutIds.size} registered breakout video IDs.`);

for (const { username } of watchlist) {
    const creatorPosts: CreatorPosts = await tregClient.fetchCreatorPosts(username);
    const breakoutVideos = breakoutService.searchForBreakoutVideos(creatorPosts, registeredBreakoutIds);
}
