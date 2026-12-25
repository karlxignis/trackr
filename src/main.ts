import type { ClientOptions } from '@notionhq/client';
import { loadsClientOptions as loadClientOptions } from './features/notion/notion-client-options.js';
import { NotionClient } from './features/notion/notion-client.js';
import type { CreatorWatchlist } from './shared/types/creator.js';

const options: ClientOptions = loadClientOptions();
const notion = new NotionClient(options);
const watchlist: CreatorWatchlist = await notion.fetchWatchlist();
