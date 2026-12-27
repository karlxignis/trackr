import type { Post } from '../../shared/types/post.js';
import type { CreatorPostsFetchResult, TregApiClient } from './client/api-client.js';
import { loadTregClientOptions, type TregClientOptions } from './treg-client-options.js';
import type { TikHubPostsResponse, TikHubVideo } from './types.js';

const POSTS_ENDPOINT = 'https://treg.to/call/tikhub.tiktok-app-v3-fetch-user-post-videos-v3';
const MAX_PAGE_SIZE = 20;
const MAX_EXTRA_PAGE_REQUESTS = 3;

export class TikHubClient implements TregApiClient {
    
    constructor(private readonly options: TregClientOptions = loadTregClientOptions()) {
        if (!Number.isSafeInteger(options.maxPostCount) || options.maxPostCount < 1) {
            throw new Error('MAX_POST_COUNT must be a positive integer.');
        }
    }

    async fetchCreatorPosts(username: string): Promise<CreatorPostsFetchResult> {
        let fetchSucceeded = false;

        const fetchCreatorPosts = async (): Promise<Post[]> => {
            const handle = username.trim().replace(/^@/, '');
            if (!handle) {
                console.warn('Skipping TikHub post fetch because a TikTok username is required.');
                return [];
            }

            try {
                const requestLimit = Math.ceil(this.options.maxPostCount / MAX_PAGE_SIZE) + MAX_EXTRA_PAGE_REQUESTS;
                const posts = new Map<string, Post>();
                const seenCursors = new Set<number>();
                let oldestUnpinnedTime = Infinity;
                let cursor = 0;
                let remaining = this.options.maxPostCount;

                while (remaining > 0) {
                    
                    if (seenCursors.size >= requestLimit) {
                        console.warn(`TikHub request limit reached for @${handle}.`, { requestLimit });
                        return [];
                    }

                    seenCursors.add(cursor);
                    const page = await this.fetchPage(handle, cursor, Math.min(MAX_PAGE_SIZE, remaining));

                    for (const video of page.aweme_list ?? []) {
                        const post = this.mapVideoToPost(video);
                        if (!post) {
                            continue;
                        }

                        if (!posts.has(post.awemeId)) {
                            posts.set(post.awemeId, post);
                        }
                        if (!video.is_top) {
                            oldestUnpinnedTime = Math.min(oldestUnpinnedTime, post.publishedAt.getTime());
                        }
                    }

                    if (!page.has_more) {
                        break;
                    }

                    // Older pinned posts only count once the chronological feed reaches them.
                    const recentPosts = [...posts.values()].filter(post => post.publishedAt.getTime() >= oldestUnpinnedTime);
                    remaining = this.options.maxPostCount - recentPosts.length;
                    if (remaining <= 0) {
                        break;
                    }

                    cursor = page.max_cursor;
                    if (!Number.isSafeInteger(cursor) || seenCursors.has(cursor)) {
                        console.warn(`TikHub returned an invalid or repeated cursor for @${handle}.`);
                        return [];
                    }
                }

                const newestPosts = [...posts.values()]
                    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
                    .slice(0, this.options.maxPostCount);
                fetchSucceeded = true;
                return newestPosts;
            } catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                console.warn(`Could not fetch TikHub posts for @${handle}.`, { reason });
                return [];
            }
        };

        const posts = await fetchCreatorPosts();
        return { username, posts, fetchSucceeded };
    }

    private readonly fetchPage = async (username: string, cursor: number, count: number) => {
        const url = new URL(POSTS_ENDPOINT);
        url.searchParams.set('unique_id', username);
        url.searchParams.set('sort_type', '0');
        url.searchParams.set('max_cursor', String(cursor));
        url.searchParams.set('count', String(count));

        const response = await fetch(url, {
            headers: { 'X-Treg-Token': this.options.apiKey },
            signal: AbortSignal.timeout(30_000),
        });

        if (!response.ok) {
            throw new Error(`Treg request for @${username} failed with HTTP ${response.status}.`);
        }

        const { code, data } = await response.json() as TikHubPostsResponse;
        if (code !== 200 || data?.status_code !== 0) {
            throw new Error(`TikHub request for @${username} failed (code ${code}, status ${data?.status_code}).`);
        }
        if (data.aweme_list !== null && !Array.isArray(data.aweme_list)) {
            throw new Error(`TikHub returned an invalid post list for @${username}.`);
        }

        return data;
    };

    private readonly mapVideoToPost = (video: TikHubVideo): Post | undefined => {
        const { aweme_id: awemeId, statistics } = video;
        const publishedAt = new Date(video.create_time * 1000);
        const url = video.share_url?.split('?')[0] ?? '';

        const isInvalidVideo = (): boolean => {
            const metrics = [
                statistics?.play_count,
                statistics?.digg_count,
                statistics?.share_count,
                statistics?.collect_count,
            ];
            const validMetrics = metrics.every(value => Number.isSafeInteger(value) && value >= 0);
            return typeof awemeId !== 'string'
                || !awemeId
                || !url
                || !Number.isFinite(publishedAt.getTime())
                || !validMetrics;
        };

        if (isInvalidVideo()) {
            console.warn('Skipping an incomplete TikHub post.', { awemeId });
            return undefined;
        }

        return {
            awemeId,
            url,
            publishedAt,
            views: statistics.play_count,
            likes: statistics.digg_count,
            shares: statistics.share_count,
            bookmarks: statistics.collect_count,
        };
    };
}
