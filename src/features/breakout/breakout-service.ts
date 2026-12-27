import type { CreatorPosts, Post } from '../../shared/types/post.js';

export interface BreakoutDetectionService {
    searchForBreakoutVideos(
        creatorPosts: CreatorPosts,
        registeredBreakoutIds: ReadonlySet<string>,
        until?: Date,
        includeOlderVideos?: boolean,
    ): Post[];
}
