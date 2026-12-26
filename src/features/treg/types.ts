export interface TikHubVideo {
    aweme_id: string;
    create_time: number;
    share_url: string;
    is_top?: number;
    statistics: {
        play_count: number;
        digg_count: number;
        share_count: number;
        collect_count: number;
    };
}

export interface TikHubPostsResponse {
    code: number;
    data: {
        status_code: number;
        aweme_list: TikHubVideo[] | null;
        has_more: number;
        max_cursor: number;
    } | null;
}
