import type { CreatorPosts } from "../../../shared/types/post.js";

export interface TregApiClient {
    fetchCreatorPosts(username: string): Promise<CreatorPosts | undefined>;
}