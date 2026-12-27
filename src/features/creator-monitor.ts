import type { Creator } from '../shared/types/creator.js';
import type { BreakoutRegistrationService } from './breakout/breakout-registration-service.js';
import type { BreakoutDetectionService } from './breakout/breakout-service.js';
import type { NotionApiClient } from './notion/notion-client.js';
import type { TregApiClient } from './treg/client/api-client.js';

export interface CreatorMonitoringService {
    monitorWatchlist(sandbox: boolean): Promise<void>;
}

export class CreatorMonitor implements CreatorMonitoringService {
    constructor(
        private readonly notionClient: NotionApiClient,
        private readonly tregClient: TregApiClient,
        private readonly breakoutService: BreakoutDetectionService & BreakoutRegistrationService,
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
        const savedBreakoutIds = await this.notionClient.registerBreakoutVideos(registrations);
        savedBreakoutIds.forEach(id => registeredBreakoutIds.add(id));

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
}
