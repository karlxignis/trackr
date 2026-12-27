import type { CreatorPosts } from "../../../shared/types/post.js";

export interface CreatorPostsFetchResult extends CreatorPosts {
    fetchSucceeded: boolean;
}

export interface TregApiClient {
    fetchCreatorPosts(username: string): Promise<CreatorPostsFetchResult>;
}
