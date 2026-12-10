import type { ItemWeightRarity } from "netim2-shared";

// La rareza normal corresponde a "Comun" en el contrato compartido.
export const ITEM_RARITY_COLORS = {
    Comun: { text: "text-gray-400", bg: "bg-gray-400", border: "border-gray-400", color: "oklch(70.7% 0.022 261.325)" },
    Magico: { text: "text-green-400", bg: "bg-green-400", border: "border-green-400", color: "oklch(79.2% 0.209 151.711)" },
    Raro: { text: "text-blue-400", bg: "bg-blue-400", border: "border-blue-400", color: "oklch(70.7% 0.165 254.624)" },
    Epico: { text: "text-amber-400", bg: "bg-amber-400", border: "border-amber-400", color: "oklch(82.8% 0.189 84.429)" },
    Unico: { text: "text-red-400", bg: "bg-red-400", border: "border-red-400", color: "oklch(70.4% 0.191 22.216)" },
    Ancestral: { text: "text-teal-300", bg: "bg-teal-300", border: "border-teal-300", color: "oklch(85.5% 0.138 181.071)" },
} as const satisfies Record<ItemWeightRarity, { text: string; bg: string; border: string; color: string }>;
