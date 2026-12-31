import type { Creator } from '../shared/types/creator.js';
import type { BreakoutRegistrationService, BreakoutVideoRegistration } from './breakout/breakout-registration-service.js';
import type { BreakoutDetectionService } from './breakout/breakout-service.js';
import { formatBreakoutVideoMessage } from './breakout/notification.js';
import type { NotionApiClient } from './notion/notion-client.js';
import type { TelegramApiClient } from './telegram/telegram-client.js';
import type { TregApiClient } from './treg/client/api-client.js';

export interface CreatorMonitoringService {
    monitorWatchlist(sandbox: boolean): Promise<void>;
}

export class CreatorMonitor implements CreatorMonitoringService {
    constructor(
        private readonly notionClient: NotionApiClient,
        private readonly tregClient: TregApiClient,
        private readonly breakoutService: BreakoutDetectionService & BreakoutRegistrationService,
        private readonly telegramClient?: TelegramApiClient,
    ) {}

    async monitorWatchlist(sandbox: boolean): Promise<void> {
        const until = new Date();
        const watchlist = await this.notionClient.fetchWatchlist();
        const hasUnregisteredCreators = watchlist.some(creator => !creator.registered);
        const registeredBreakoutIds = await this.notionClient.fetchBreakouts(until, hasUnregisteredCreators);

        console.log(`Loaded ${watchlist.length} creators and ${registeredBreakoutIds.size} registered breakout video IDs.`);

        for (const creator of watchlist) {
            await this.monitorCreator(creator, registeredBreakoutIds, until, sandbox);
        }
    }

    private readonly monitorCreator = async (
        { username, notionPageId, registered }: Creator,
        registeredBreakoutIds: Set<string>,
        until: Date,
        sandbox: boolean,
    ): Promise<void> => {
        const creatorPosts = await this.tregClient.fetchCreatorPosts(username);
        if (!creatorPosts.fetchSucceeded) {
            return;
        }

        const breakoutVideos = this.breakoutService.searchForBreakoutVideos(
            creatorPosts,
            registeredBreakoutIds,
            until,
            !registered,
        );
        if (sandbox) {
            return;
        }

        const registrations = this.breakoutService.createBreakoutRegistrations(creatorPosts, breakoutVideos, notionPageId);
        for (const registration of registrations) {
            await this.registerAndNotifyBreakoutVideo(username, registration, registeredBreakoutIds);
        }

        const allBreakoutsSaved = breakoutVideos.every(post => registeredBreakoutIds.has(post.awemeId));
        if (!registered && allBreakoutsSaved) {
            try {
                await this.notionClient.markCreatorRegistered(notionPageId);
            } catch (error) {
                console.warn('Could not mark creator as registered in Notion.', {
                    username,
                    reason: error instanceof Error ? error.message : String(error),
                });
            }
        }
    };

    private readonly registerAndNotifyBreakoutVideo = async (
        username: string,
        registration: BreakoutVideoRegistration,
        registeredBreakoutIds: Set<string>,
    ): Promise<void> => {
        const videoId = registration.post.awemeId;
        if (registeredBreakoutIds.has(videoId)) {
            return;
        }

        const savedVideo = await this.notionClient.registerBreakoutVideo(registration);
        if (!savedVideo) {
            return;
        }
        registeredBreakoutIds.add(videoId);

        if (!this.telegramClient) {
            return;
        }

        const { notionPageId, notionPageUrl } = savedVideo;
        const { post, medianViews } = registration;
        try {
            const message = formatBreakoutVideoMessage({ username, post, medianViews, notionPageUrl });
            await this.telegramClient.sendMessage(message);
        } catch (error) {
            console.warn('Could not send breakout video notification to Telegram.', {
                videoId,
                notionPageId,
                reason: error instanceof Error ? error.message : String(error),
            });
            return;
        }

        try {
            await this.notionClient.markBreakoutVideoNotified(notionPageId, new Date());
        } catch (error) {
            console.warn('Sent breakout video notification but could not save notified_at in Notion.', {
                videoId,
                notionPageId,
                reason: error instanceof Error ? error.message : String(error),
            });
        }
    };
}
