export const NETIM_AURA_COLORS = {
    green: [45, 220, 95],
    blue: [55, 145, 255],
    skyBlue: [90, 210, 255],
    red: [240, 55, 65],
    purple: [170, 75, 245],
    gold: [245, 180, 55],
} as const;

export type NetimAuraColor = keyof typeof NETIM_AURA_COLORS;

/** Add the color of each Netim here as its artwork becomes available. */
export const NETIM_AURA_COLOR_BY_ID: Readonly<Partial<Record<number, NetimAuraColor>>> = {
    18: "green",
    19: "skyBlue",
};

export const getNetimAuraColor = (
    id: number,
    colorsById: Readonly<Partial<Record<number, NetimAuraColor>>> = NETIM_AURA_COLOR_BY_ID,
): NetimAuraColor => colorsById[id] ?? "green";
