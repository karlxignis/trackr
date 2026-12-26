import { loadsNotionClientOptions as loadNotionClientOptions } from './features/notion/notion-client-options.js';
import { NotionClient } from './features/notion/notion-client.js';
import { loadTregClientOptions } from './features/treg/treg-client-options.js';
import { TikHubClient } from './features/treg/treg-client.js';
import type { CreatorPosts } from './shared/types/post.js';

const { clientOptions, readOptions } = loadNotionClientOptions();
const tregClientOptions = loadTregClientOptions();
const notionClient = new NotionClient(clientOptions, readOptions);
const tregClient = new TikHubClient(tregClientOptions);
const [watchlist, registeredOutliers] = await Promise.all([
    notionClient.fetchWatchlist(),
    notionClient.fetchOutliers(),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredOutliers.size} registered outlier IDs.`);

for (const { username } of watchlist) {
    const creatorPosts: CreatorPosts | undefined = await tregClient.fetchCreatorPosts(username);
    if (creatorPosts) {
        console.log('Fetched creator posts:', creatorPosts);
    }
}
