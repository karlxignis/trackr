import assert from 'node:assert/strict';
import test from 'node:test';
import { CreatorOutlierService } from '../src/features/outlier-service.ts';
import { defaultOutlierSelectionOptions } from '../src/features/outlier/outlier-service-options.ts';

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

const select = (posts, registeredOutlierIds = new Set(), options) =>
    new CreatorOutlierService(options).searchForOutliers({ username, posts }, registeredOutlierIds, now);

test('qualifies at 4× using one older comparison post', t => {
    const log = t.mock.method(console, 'log', () => {});
    const candidate = post('candidate', 8000);
    const baseline = post('older', 2000, old);

    assert.deepEqual(select([candidate, baseline]), [candidate]);
    assert.deepEqual(select([{ ...candidate, views: 7999 }, baseline]), []);
    const detections = log.mock.calls.filter(({ arguments: args }) => args[0] === 'Detected outlier');
    assert.equal(detections.length, 1);
    assert.equal(detections[0].arguments[1].medianViews, 2000);
    assert.equal(detections[0].arguments[1].multiplier, 4);
});

test('excludes the exact cutoff and future posts', t => {
    t.mock.method(console, 'log', () => {});
    const baseline = post('older', 2000, old);
    const onCutoff = post('candidate', 8000, cutoff);
    const afterCutoff = post('candidate', 8000, new Date(cutoff.getTime() + 1));
    const inFuture = post('candidate', 8000, new Date(now.getTime() + 1));

    assert.deepEqual(select([onCutoff, baseline]), []);
    assert.deepEqual(select([afterCutoff, baseline]), [afterCutoff]);
    assert.deepEqual(select([inFuture, baseline]), []);
});

test('warns and uses the default monitoring window when the configured start is invalid', t => {
    t.mock.method(console, 'log', () => {});
    const warn = t.mock.method(console, 'warn', () => {});
    const options = { ...defaultOutlierSelectionOptions, monitoringWindowHours: Number.MAX_VALUE };
    const candidate = post('candidate', 8000, new Date(cutoff.getTime() + 1));
    const baseline = post('older', 2000, old);

    assert.deepEqual(select([candidate, baseline], new Set(), options), [candidate]);
    assert.match(warn.mock.calls[0].arguments[0], /using the default of 72 hours/i);
});

test('skips registered posts as candidates and includes them in the baseline', t => {
    t.mock.method(console, 'log', () => {});
    const registered = post('registered', 20_000);
    const candidate = post('candidate', 8000);
    const baseline = post('older', 2000, old);

    assert.deepEqual(select([registered, candidate, baseline]), [registered]);
    assert.deepEqual(select([registered, candidate, baseline], new Set(['registered'])), []);
});

test('warns and skips when the baseline median is zero', t => {
    t.mock.method(console, 'log', () => {});
    const warn = t.mock.method(console, 'warn', () => {});

    assert.deepEqual(select([post('candidate', 8000), post('older', 0, old)]), []);
    assert.equal(warn.mock.callCount(), 1);
});

test('warns and skips when the configured minimum baseline is unavailable', t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const options = { ...defaultOutlierSelectionOptions, minBaselinePostCount: 2 };

    assert.deepEqual(select([post('candidate', 8000), post('older', 2000, old)], new Set(), options), []);
    assert.equal(warn.mock.callCount(), 1);
});

test('returns and logs each qualifying post', t => {
    const log = t.mock.method(console, 'log', () => {});
    const first = post('first', 9000);
    const second = post('second', 8000);
    const baseline = ['old-1', 'old-2', 'old-3'].map(id => post(id, 2000, old));

    assert.deepEqual(select([first, second, ...baseline]), [first, second]);
    const detections = log.mock.calls.filter(({ arguments: args }) => args[0] === 'Detected outlier');
    assert.deepEqual(detections.map(({ arguments: args }) => args[1].awemeId), ['first', 'second']);
});
