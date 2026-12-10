import type { BonusTierLv } from "netim2-shared";

export const BONUS_TIER_COLORS = {
    1: { text: "text-green-300", bg: "bg-green-300", border: "border-green-300" },
    2: { text: "text-blue-300", bg: "bg-blue-300", border: "border-blue-300" },
    3: { text: "text-amber-300", bg: "bg-amber-300", border: "border-amber-300" },
    4: { text: "text-red-300", bg: "bg-red-300", border: "border-red-300" },
} as const satisfies Record<BonusTierLv, { text: string; bg: string; border: string }>;
