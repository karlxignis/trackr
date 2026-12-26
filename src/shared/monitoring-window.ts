const millisecondsPerHour = 60 * 60 * 1000;
export const defaultMonitoringWindowHours = 72;

export const loadMonitoringWindowHours = (): number =>
    Number(process.env.MONITORING_WINDOW_HOURS ?? defaultMonitoringWindowHours);

export const getMonitoringWindow = (until: Date, hours: number): { begin: Date; end: Date } => {
    const begin = new Date(until.getTime() - hours * millisecondsPerHour);
    if (hours > 0 && Number.isFinite(begin.getTime())) {
        return { begin, end: until };
    }

    console.warn(`Invalid monitoring window. Using the default of ${defaultMonitoringWindowHours} hours.`, {
        monitoringWindowHours: hours,
    });
    const end = Number.isFinite(until.getTime()) ? until : new Date();
    return {
        begin: new Date(end.getTime() - defaultMonitoringWindowHours * millisecondsPerHour),
        end,
    };
};
