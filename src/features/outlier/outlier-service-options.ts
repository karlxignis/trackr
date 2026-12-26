export interface OutlierSelectionOptions {
    monitoringWindowHours: number;
    outlierMultiplier: number;
    minBaselinePostCount: number;
}

export const defaultOutlierSelectionOptions: Readonly<OutlierSelectionOptions> = {
    monitoringWindowHours: defaultMonitoringWindowHours,
    outlierMultiplier: 4,
    minBaselinePostCount: 1,
};

export const loadOutlierSelectionOptions = (): OutlierSelectionOptions => {
    const monitoringWindowHours = loadMonitoringWindowHours();
    const maxPostCount = Number(process.env.MAX_POST_COUNT ?? 30);
    if (!Number.isSafeInteger(maxPostCount) || maxPostCount < 1) {
        throw new Error('MAX_POST_COUNT must be a positive integer.');
    }

    const outlierMultiplier = Number(process.env.OUTLIER_MULTIPLIER ?? defaultOutlierSelectionOptions.outlierMultiplier);
    if (!Number.isFinite(outlierMultiplier) || outlierMultiplier <= 0) {
        throw new Error('OUTLIER_MULTIPLIER must be a positive number.');
    }

    const minBaselinePostCount = Number(
        process.env.MIN_BASELINE_POST_COUNT ?? defaultOutlierSelectionOptions.minBaselinePostCount,
    );
    if (!Number.isSafeInteger(minBaselinePostCount) || minBaselinePostCount < 1 || minBaselinePostCount >= maxPostCount) {
        throw new Error('MIN_BASELINE_POST_COUNT must be a positive integer smaller than MAX_POST_COUNT.');
    }

    return { monitoringWindowHours, outlierMultiplier, minBaselinePostCount };
};
import { defaultMonitoringWindowHours, loadMonitoringWindowHours } from '../../shared/monitoring-window.js';

