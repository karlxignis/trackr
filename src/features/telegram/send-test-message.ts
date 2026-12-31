import { formatBreakoutVideoMessage } from '../breakout/notification.js';
import { loadsNotionClientOptions } from '../notion/notion-client-options.js';
import { NotionClient } from '../notion/notion-client.js';
import { loadTelegramOptions } from './telegram-client-options.js';
import { TelegramClient } from './telegram-client.js';

const notionClient = new NotionClient(loadsNotionClientOptions());
const telegramClient = new TelegramClient(loadTelegramOptions());
const breakoutVideo = await notionClient.fetchFirstBreakoutVideo();
if (!breakoutVideo) {
    throw new Error('No breakout videos found in the Notion Breakouts database.');
}

await telegramClient.sendMessage(`Trackr test notification\n\n${formatBreakoutVideoMessage(breakoutVideo)}`);
console.log(`Sent Telegram test notification for @${breakoutVideo.username}.`);
