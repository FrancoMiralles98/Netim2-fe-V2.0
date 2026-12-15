/** Keep backend hit order, allowing identical percentages to resolve together. */
export const getSkillHitTimes = (
    durationMs: number,
    hitCount: number,
    hitTimings: readonly number[] = [],
    intervalMs = 450,
): number[] => {
    const times: number[] = [];
    for (let index = 0; index < hitCount; index++) {
        const percentage = hitTimings[index];
        const previous = times[index - 1] ?? 0;
        const time = percentage !== undefined && Number.isFinite(percentage)
            ? durationMs * Math.max(1, Math.min(100, percentage)) / 100
            : Math.max(durationMs, index > 0 ? previous + intervalMs : 0);
        times.push(Math.max(previous, time));
    }
    return times;
};
