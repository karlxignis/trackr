import type { CreatorPosts } from '../../shared/types/post.js';

export interface CreatorStatisticsService {
    calculateCreatorViewMedian(creatorPosts: CreatorPosts): number | undefined;
}
