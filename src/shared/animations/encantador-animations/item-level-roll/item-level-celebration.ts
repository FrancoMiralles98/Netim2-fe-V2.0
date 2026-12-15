export const getItemLevelCelebration = (value: number) => {
    if (!Number.isFinite(value) || value < 1) return { sparks: 0, glints: 0, distance: 0, pulse: false };
    if (value <= 40) return { sparks: 7, glints: 0, distance: 32, pulse: false };
    if (value <= 70) return { sparks: 12, glints: 6, distance: 50, pulse: false };
    return { sparks: 28, glints: 12, distance: 76, pulse: true };
};
