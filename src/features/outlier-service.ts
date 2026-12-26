import { getMonitoringWindow } from '../shared/monitoring-window.js';
import type { CreatorPosts, Post } from '../shared/types/post.js';
import type { CreatorStatisticsService } from './creator-statistics/creator-statistics-service.js';
import { defaultOutlierDetectionOptions, type OutlierSelectionOptions } from './outlier/outlier-service-options.js';
import type { OutlierDetectionService } from './outlier/outlier-service.js';

export class CreatorOutlierService implements OutlierDetectionService, CreatorStatisticsService {
    constructor(private readonly options: Readonly<OutlierSelectionOptions> = defaultOutlierDetectionOptions) {}

    searchForOutliers(
        { username, posts }: CreatorPosts,
        registeredOutlierIds: ReadonlySet<string>,
        until = new Date(),
    ): Post[] {
        const getPostsNewerThan = (time: Date): Post[] => posts.filter(post => post.publishedAt > time);
        const { monitoringWindowHours, minBaselinePostCount, outlierMultiplier } = this.options;
        const { begin: windowStart, end: windowEnd } = getMonitoringWindow(until, monitoringWindowHours);

        const outliers: Post[] = [];
        for (const candidate of getPostsNewerThan(windowStart)) {
            if (candidate.publishedAt > windowEnd || registeredOutlierIds.has(candidate.awemeId)) {
                continue;
            }

            const baselinePosts = posts.filter(post => post.awemeId !== candidate.awemeId);
            if (baselinePosts.length < minBaselinePostCount) {
                console.warn('Skipping outlier detection for a post with too few baseline posts.', {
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

                console.warn('Skipping outlier detection for a post without a positive baseline median.', {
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
            if (multiplier >= outlierMultiplier) {
                console.log('Detected outlier', {
                    username,
                    awemeId: candidate.awemeId,
                    url: candidate.url,
                    views: candidate.views,
                    medianViews,
                    multiplier,
                });
                outliers.push(candidate);
            }
        }

        return outliers;
    }

    calculateCreatorViewMedian({ username, posts }: CreatorPosts): number | undefined {
        const views = posts.map(post => post.views).sort((a, b) => a - b);
        const lowerMiddle = views[Math.floor((views.length - 1) / 2)];
        const upperMiddle = views[Math.floor(views.length / 2)];

        if (lowerMiddle === undefined || upperMiddle === undefined) {
            console.warn(`Could not calculate median views for creator ${username}`);
            return undefined;
        }

        const median = (lowerMiddle + upperMiddle) / 2;
        console.log(`Median views for ${username}: ${median}`);
        return median;
    }
}
