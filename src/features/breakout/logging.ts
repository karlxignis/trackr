import type { Post } from '../../shared/types/post.js';

export const logBreakoutVideos = (username: string, posts: readonly Post[]): void => {
    if (posts.length === 0) {
        return;
    }

    const handle = username.replace(/^@/, '');
    const videoLabel = posts.length === 1 ? 'breakout video' : 'breakout videos';
    console.log(`Detected ${posts.length} ${videoLabel} for creator @${handle}.`, posts);
};
