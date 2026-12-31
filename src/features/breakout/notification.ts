import type { Post } from '../../shared/types/post.js';

export interface BreakoutVideoNotification {
    username: string;
    post: Pick<Post, 'url' | 'publishedAt' | 'views'>;
    medianViews: number;
    notionPageUrl: string;
}

export const formatBreakoutVideoMessage = (
    { username, post, medianViews, notionPageUrl }: BreakoutVideoNotification,
): string => {
    const handle = username.replace(/^@/, '');
    const publishedAt = post.publishedAt.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'UTC',
    });

    return [
        `Breakout video from @${handle}`,
        `Views at detection: ${post.views.toLocaleString('en-US')}`,
        `Baseline median views: ${medianViews.toLocaleString('en-US')}`,
        `Multiplier: ${(post.views / medianViews).toFixed(2)}×`,
        `Published: ${publishedAt} UTC`,
        '',
        `TikTok: ${post.url}`,
        `Notion: ${notionPageUrl}`,
    ].join('\n');
};
