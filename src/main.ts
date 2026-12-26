import { loadsNotionClientOptions as loadNotionClientOptions } from './features/notion/notion-client-options.js';
import { NotionClient } from './features/notion/notion-client.js';
import { CreatorOutlierService } from './features/outlier-service.js';
import { loadOutlierDetectionOptions } from './features/outlier/outlier-service-options.js';
import { loadTregClientOptions } from './features/treg/treg-client-options.js';
import { TikHubClient } from './features/treg/treg-client.js';
import { loadTrackrOptions } from './shared/types/context.js';
import type { CreatorPosts } from './shared/types/post.js';


const { tregOptions, notionOptions, outlierDetectionOptions } = loadTrackrOptions()
const notionClient = new NotionClient(notionOptions);
const tregClient = new TikHubClient(tregOptions);
const outlierService = new CreatorOutlierService(outlierDetectionOptions);
const [watchlist, registeredOutliers] = await Promise.all([
    notionClient.fetchWatchlist(),
    notionClient.fetchOutliers(),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredOutliers.size} registered outlier IDs.`);

for (const { username } of watchlist) {
    const creatorPosts: CreatorPosts | undefined = await tregClient.fetchCreatorPosts(username);
    if (creatorPosts) {
        console.log('Fetched creator posts:', creatorPosts);
        outlierService.searchForOutliers(creatorPosts, registeredOutliers);
    }
}
