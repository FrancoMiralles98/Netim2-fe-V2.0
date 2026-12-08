import type { ItemWeightRarity } from "netim2-shared";
import { ITEM_RARITY_COLORS } from "../../../colors/item-rarity-colors";

export interface RarityAuraConfig {
    color: string;
    level: number;
    count: number;
    alpha: number;
    radius: number;
}

/** Visual progression approved in the six-rarity preview. */
export const RARITY_AURAS = {
    Comun: { color: ITEM_RARITY_COLORS.Comun.color, level: 0, count: 10, alpha: .22, radius: 29 },
    Magico: { color: ITEM_RARITY_COLORS.Magico.color, level: 1, count: 20, alpha: .38, radius: 34 },
    Raro: { color: ITEM_RARITY_COLORS.Raro.color, level: 2, count: 32, alpha: .5, radius: 39 },
    Epico: { color: ITEM_RARITY_COLORS.Epico.color, level: 3, count: 48, alpha: .63, radius: 44 },
    Unico: { color: ITEM_RARITY_COLORS.Unico.color, level: 4, count: 66, alpha: .77, radius: 49 },
    Ancestral: { color: ITEM_RARITY_COLORS.Ancestral.color, level: 5, count: 90, alpha: .9, radius: 55 },
} as const satisfies Record<ItemWeightRarity, RarityAuraConfig>;
