import { NotionClient } from './features/notion/notion-client.js';
import { CreatorOutlierService } from './features/outlier-service.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';
import type { CreatorPosts, Post } from './shared/types/post.js';

const { tregOptions, notionOptions, outlierDetectionOptions } = loadTrackrOptions();
const notionClient = new NotionClient(notionOptions);
const tregClient = new TikHubClient(tregOptions);
const outlierService = new CreatorOutlierService(outlierDetectionOptions);
const [watchlist, registeredOutliers] = await Promise.all([
    notionClient.fetchWatchlist(),
    notionClient.fetchOutliers(),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredOutliers.size} registered outlier IDs.`);

for (const { username } of watchlist) {
    console.log(`Searching outliers from @${username.replace(/^@/, '')}`);
    const creatorPosts: CreatorPosts = await tregClient.fetchCreatorPosts(username);
    const creatorOutliers: Post[] = outlierService.searchForOutliers(creatorPosts, registeredOutliers);
    console.log(creatorOutliers);
}
