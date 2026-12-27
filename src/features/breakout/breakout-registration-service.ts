import type { CreatorPosts, Post } from '../../shared/types/post.js';

export interface BreakoutVideoRegistration {
    post: Post;
    creatorPageId: string;
    detectedAt: Date;
    medianViews: number;
}

export interface BreakoutRegistrationService {
    createBreakoutRegistrations(
        creatorPosts: CreatorPosts,
        breakoutVideos: readonly Post[],
        creatorPageId: string,
    ): BreakoutVideoRegistration[];
}
