import assert from 'node:assert/strict';
import test from 'node:test';
import { CreatorBreakoutService } from '../src/features/breakout-service.ts';
import { defaultBreakoutDetectionOptions } from '../src/features/breakout/breakout-service-options.ts';

const now = new Date('2026-12-25T12:00:00Z');
const cutoff = new Date('2026-12-22T12:00:00Z');
const old = new Date('2026-12-20T12:00:00Z');
const username = 'creator';

const post = (awemeId, views, publishedAt = now) => ({
    awemeId,
    views,
    publishedAt,
    url: `https://www.tiktok.com/@${username}/video/${awemeId}`,
    likes: 0,
    shares: 0,
    bookmarks: 0,
});

const select = (posts, registeredBreakoutIds = new Set(), options) =>
    new CreatorBreakoutService(options).searchForBreakoutVideos({ username, posts }, registeredBreakoutIds, now);

test('qualifies at the exact threshold using one older comparison post', () => {
    const baseline = post('older', 2000, old);
    const thresholdViews = baseline.views * defaultBreakoutDetectionOptions.breakoutMultiplier;
    const candidate = post('candidate', thresholdViews);

    assert.deepEqual(select([candidate, baseline]), [candidate]);
    assert.deepEqual(select([{ ...candidate, views: thresholdViews - 1 }, baseline]), []);
});

test('excludes the exact cutoff and future posts', () => {
    const baseline = post('older', 2000, old);
    const onCutoff = post('candidate', 8000, cutoff);
    const afterCutoff = post('candidate', 8000, new Date(cutoff.getTime() + 1));
    const inFuture = post('candidate', 8000, new Date(now.getTime() + 1));

    assert.deepEqual(select([onCutoff, baseline]), []);
    assert.deepEqual(select([afterCutoff, baseline]), [afterCutoff]);
    assert.deepEqual(select([inFuture, baseline]), []);
});

test('considers older videos during the initial scan and skips previously saved videos', () => {
    const service = new CreatorBreakoutService();
    const candidate = post('candidate', 10000, old);
    const creatorPosts = { username, posts: [candidate, post('comparison', 2000, old)] };

    assert.deepEqual(service.searchForBreakoutVideos(creatorPosts, new Set(), now), []);
    assert.deepEqual(service.searchForBreakoutVideos(creatorPosts, new Set(), now, true), [candidate]);
    assert.deepEqual(service.searchForBreakoutVideos(creatorPosts, new Set([candidate.awemeId]), now, true), []);
});

test('warns and uses the default monitoring window when the configured start is invalid', t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const options = { ...defaultBreakoutDetectionOptions, monitoringWindowHours: Number.MAX_VALUE };
    const candidate = post('candidate', 8000, new Date(cutoff.getTime() + 1));
    const baseline = post('older', 2000, old);

    assert.deepEqual(select([candidate, baseline], new Set(), options), [candidate]);
    assert.match(warn.mock.calls[0].arguments[0], /using the default of 72 hours/i);
});

test('skips registered breakout videos as candidates and includes them in the baseline', () => {
    const registered = post('registered', 20_000);
    const candidate = post('candidate', 8000);
    const baseline = post('older', 2000, old);

    assert.deepEqual(select([registered, candidate, baseline]), [registered]);
    assert.deepEqual(select([registered, candidate, baseline], new Set(['registered'])), []);
});

test('warns and skips when the baseline median is zero', t => {
    const warn = t.mock.method(console, 'warn', () => {});

    assert.deepEqual(select([post('candidate', 8000), post('older', 0, old)]), []);
    assert.equal(warn.mock.callCount(), 1);
});

test('warns and skips when the configured minimum baseline is unavailable', t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const options = { ...defaultBreakoutDetectionOptions, minBaselinePostCount: 2 };

    assert.deepEqual(select([post('candidate', 8000), post('older', 2000, old)], new Set(), options), []);
    assert.equal(warn.mock.callCount(), 1);
});

test('returns each qualifying breakout video', () => {
    const first = post('first', 9000);
    const second = post('second', 8000);
    const baseline = ['old-1', 'old-2', 'old-3'].map(id => post(id, 2000, old));

    assert.deepEqual(select([first, second, ...baseline]), [first, second]);
});
