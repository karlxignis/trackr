import { getMonitoringWindow } from '../shared/monitoring-window.js';
import type { CreatorPosts, Post } from '../shared/types/post.js';
import type { CreatorStatisticsService } from './creator-statistics/creator-statistics-service.js';
import { defaultBreakoutDetectionOptions, type BreakoutDetectionOptions } from './breakout/breakout-service-options.js';
import type { BreakoutDetectionService } from './breakout/breakout-service.js';
import { logBreakoutVideos } from './breakout/logging.js';

export class CreatorBreakoutService implements BreakoutDetectionService, CreatorStatisticsService {
    constructor(private readonly options: Readonly<BreakoutDetectionOptions> = defaultBreakoutDetectionOptions) {}

    searchForBreakoutVideos(
        { username, posts }: CreatorPosts,
        registeredBreakoutIds: ReadonlySet<string>,
        until = new Date(),
    ): Post[] {
        console.log(`Searching for breakout videos from creator @${username}.`);
        const getPostsNewerThan = (time: Date): Post[] => posts.filter(post => post.publishedAt > time);
        const { monitoringWindowHours, minBaselinePostCount, breakoutMultiplier } = this.options;
        const { begin: windowStart, end: windowEnd } = getMonitoringWindow(until, monitoringWindowHours);

        const breakouts: Post[] = [];
        for (const candidate of getPostsNewerThan(windowStart)) {
            if (candidate.publishedAt > windowEnd || registeredBreakoutIds.has(candidate.awemeId)) {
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
