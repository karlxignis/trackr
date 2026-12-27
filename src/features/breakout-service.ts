import { getMonitoringWindow } from '../shared/monitoring-window.js';
import type { CreatorPosts, Post } from '../shared/types/post.js';
import type { BreakoutRegistrationService, BreakoutVideoRegistration } from './breakout/breakout-registration-service.js';
import type { CreatorStatisticsService } from './creator-statistics/creator-statistics-service.js';
import { defaultBreakoutDetectionOptions, type BreakoutDetectionOptions } from './breakout/breakout-service-options.js';
import type { BreakoutDetectionService } from './breakout/breakout-service.js';
import { logBreakoutVideos } from './breakout/logging.js';

export class CreatorBreakoutService implements BreakoutDetectionService, BreakoutRegistrationService, CreatorStatisticsService {
    constructor(private readonly options: Readonly<BreakoutDetectionOptions> = defaultBreakoutDetectionOptions) {}

    searchForBreakoutVideos(
        { username, posts }: CreatorPosts,
        registeredBreakoutIds: ReadonlySet<string>,
        until = new Date(),
        includeOlderVideos = false,
    ): Post[] {
        const scan = includeOlderVideos ? 'initial breakout videos' : 'breakout videos';
        console.log(`Searching for ${scan} from creator @${username}.`);
        const getPostsNewerThan = (time: Date): Post[] => posts.filter(post => post.publishedAt > time);
        const { monitoringWindowHours, minBaselinePostCount, breakoutMultiplier } = this.options;
        const timeWindow = includeOlderVideos ? undefined : getMonitoringWindow(until, monitoringWindowHours);
        const candidates = timeWindow ? getPostsNewerThan(timeWindow.begin) : posts;

        const breakouts: Post[] = [];
        for (const candidate of candidates) {
            if (registeredBreakoutIds.has(candidate.awemeId) || (timeWindow && candidate.publishedAt > timeWindow.end)) {
                continue;
            }

            const baselinePosts = posts.filter(post => post.awemeId !== candidate.awemeId);
            if (baselinePosts.length < minBaselinePostCount) {
                console.warn('Skipping breakout video detection for a post with too few baseline posts.', {
                    username,
                    awemeId: candidate.awemeId,
                    baselineCount: baselinePosts.length,
                    minBaselinePostCount,
                });
                continue;
            }

            const isInvalidMedian = (medianViews: number): boolean => {
                if (Number.isFinite(medianViews) && medianViews > 0) {
                    return false;
                }

                console.warn('Skipping breakout video detection for a post without a positive baseline median.', {
                    username,
                    awemeId: candidate.awemeId,
                    medianViews,
                });
                return true;
            };

            const medianViews = this.calculateCreatorViewMedian({ username, posts: baselinePosts }) ?? Number.NaN;
            if (isInvalidMedian(medianViews)) {
                continue;
            }

            const multiplier = candidate.views / medianViews;
            if (multiplier >= breakoutMultiplier) {
                breakouts.push(candidate);
            }
        }

        logBreakoutVideos(username, breakouts);
        return breakouts;
    }

    createBreakoutRegistrations(
        { username, posts }: CreatorPosts,
        breakoutVideos: readonly Post[],
        creatorPageId: string,
    ): BreakoutVideoRegistration[] {
        const detectedAt = new Date();
        const registrations: BreakoutVideoRegistration[] = [];

        for (const post of breakoutVideos) {
            const baselinePosts = posts.filter(other => other.awemeId !== post.awemeId);
            const medianViews = this.calculateCreatorViewMedian({ username, posts: baselinePosts });
            if (medianViews === undefined || !Number.isFinite(medianViews) || medianViews <= 0) {
                console.warn('Skipping breakout video registration without a positive baseline median.', {
                    username,
                    videoId: post.awemeId,
                });
                continue;
            }

            registrations.push({ post, creatorPageId, detectedAt, medianViews });
        }

        return registrations;
    }

    calculateCreatorViewMedian({ username, posts }: CreatorPosts): number | undefined {
        const views = posts.map(post => post.views).sort((a, b) => a - b);
        const lowerMiddle = views[Math.floor((views.length - 1) / 2)];
        const upperMiddle = views[Math.floor(views.length / 2)];

        if (lowerMiddle === undefined || upperMiddle === undefined) {
            console.warn(`Could not calculate median views for creator ${username}`);
            return undefined;
        }

        return (lowerMiddle + upperMiddle) / 2;
    }
}
