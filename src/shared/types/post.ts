export interface Post {
    /** TikTok video ID, passed to TikHub V3 as `aweme_id`. */
    awemeId: string;
    url: string;
    publishedAt: Date;
    views: number;
    likes: number;
    shares: number;
    bookmarks: number;
}

export interface CreatorPosts {
    username: string;
    posts: Post[];
}
