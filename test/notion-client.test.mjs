import assert from 'node:assert/strict';
import test from 'node:test';
import { NotionClient } from '../src/features/notion/notion-client.ts';

test('requests the properties needed to format the first breakout video', async () => {
    const videoUrl = 'https://www.tiktok.com/@creator/video/123';
    const notionPageUrl = 'https://app.notion.com/p/breakout';
    const publishedAt = '2026-12-30T16:58:00.000Z';
    const client = new NotionClient({
        clientOptions: {
            auth: 'test-token',
            fetch: async (input, request) => {
                const url = new URL(input);
                assert.equal(url.pathname, '/v1/data_sources/breakouts/query');
                assert.equal(JSON.parse(request.body).page_size, 1);
                assert.deepEqual(url.searchParams.getAll('filter_properties').sort(), [
                    'creator', 'median_views', 'published_at', 'url', 'views',
                ]);

                return Response.json({
                    results: [{
                        object: 'page',
                        id: 'breakout',
                        url: notionPageUrl,
                        properties: {
                            url: { type: 'url', url: videoUrl },
                            published_at: { type: 'date', date: { start: publishedAt } },
                            views: { type: 'number', number: 4805 },
                            median_views: { type: 'number', number: 608 },
                        },
                    }],
                });
            },
        },
        readOptions: { breakoutsDataSourceId: 'breakouts', watchlistDataSourceId: 'watchlist', monitoringWindowHours: 72 },
    });

    assert.deepEqual(await client.fetchFirstBreakoutVideo(), {
        username: 'creator',
        post: { url: videoUrl, publishedAt: new Date(publishedAt), views: 4805 },
        medianViews: 608,
        notionPageUrl,
    });
});
