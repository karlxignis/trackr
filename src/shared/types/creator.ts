export interface Creator {
    notionPageId: string;
    username: string;
    profileUrl: string;
    registered: boolean;
}

export type CreatorWatchlist = Creator[]
