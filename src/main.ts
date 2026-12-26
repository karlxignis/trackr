import { loadsClientOptions as loadClientOptions } from './features/notion/notion-client-options.js';
import { NotionClient } from './features/notion/notion-client.js';

const { clientOptions, readOptions } = loadClientOptions();
const notion = new NotionClient(clientOptions, readOptions);
const [watchlist, registeredOutliers] = await Promise.all([
    notion.fetchWatchlist(),
    notion.fetchOutliers(),
]);

console.log(`Loaded ${watchlist.length} creators and ${registeredOutliers.size} registered outlier IDs.`);
