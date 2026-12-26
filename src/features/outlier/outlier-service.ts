import type { CreatorPosts, Post } from '../../shared/types/post.js';

export interface OutlierDetectionService {
    searchForOutliers(
        creatorPosts: CreatorPosts,
        registeredOutlierIds: ReadonlySet<string>,
        until?: Date,
    ): Post[];
}
