import type { CreatorPosts, Post } from '../../shared/types/post.js';

export interface OutlierSelectionService {
    searchForOutliers(
        creatorPosts: CreatorPosts,
        registeredOutlierIds: ReadonlySet<string>,
        now?: Date,
    ): Post[];
}
