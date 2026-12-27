import { defaultMonitoringWindowHours, loadMonitoringWindowHours } from '../../shared/monitoring-window.js';

export interface BreakoutDetectionOptions {
    monitoringWindowHours: number;
    breakoutMultiplier: number;
    minBaselinePostCount: number;
}

export const defaultBreakoutDetectionOptions: Readonly<BreakoutDetectionOptions> = {
    monitoringWindowHours: defaultMonitoringWindowHours,
    breakoutMultiplier: 4,
    minBaselinePostCount: 1,
};

export const loadBreakoutDetectionOptions = (): BreakoutDetectionOptions => {
    const monitoringWindowHours = loadMonitoringWindowHours();
    const maxPostCount = Number(process.env.MAX_POST_COUNT);
    if (!Number.isSafeInteger(maxPostCount) || maxPostCount < 1) {
        throw new Error('MAX_POST_COUNT must be a positive integer.');
    }

    const breakoutMultiplier = Number(process.env.BREAKOUT_MULTIPLIER ?? defaultBreakoutDetectionOptions.breakoutMultiplier);
    if (!Number.isFinite(breakoutMultiplier) || breakoutMultiplier <= 0) {
        throw new Error('BREAKOUT_MULTIPLIER must be a positive number.');
    }

    const minBaselinePostCount = Number(
        process.env.MIN_BASELINE_POST_COUNT ?? defaultBreakoutDetectionOptions.minBaselinePostCount,
    );
    if (!Number.isSafeInteger(minBaselinePostCount) || minBaselinePostCount < 1 || minBaselinePostCount >= maxPostCount) {
        throw new Error('MIN_BASELINE_POST_COUNT must be a positive integer smaller than MAX_POST_COUNT.');
    }

    return { monitoringWindowHours, breakoutMultiplier, minBaselinePostCount };
};
