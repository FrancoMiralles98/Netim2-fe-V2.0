import type { ItemWeightRarity, ItemWeightRarityConfig } from "netim2-shared";

const RARITIES: ItemWeightRarity[] = ["Comun", "Magico", "Raro", "Epico", "Unico", "Ancestral"];
export const buildRarityScale = (thresholds: Record<ItemWeightRarity, number>, config: ItemWeightRarityConfig, maxWeight?: number) => {
    // Public weights are minimum thresholds at the backend's reference ItemLv.
    const reference = [...RARITIES].reverse().find(rarity => config[rarity].minPercentage > 0 && thresholds[rarity] > 0);
    if (maxWeight === undefined && !reference) return null;
    // Equipment responses provide the exact reference used to calculate rarity.
    // Keep legacy sessions compatible until their inventory has been refreshed.
    const maximum = maxWeight ?? (reference ? thresholds[reference] * 100 / config[reference].minPercentage : 0);
    if (!Number.isFinite(maximum) || maximum <= 0) return null;
    const segments = RARITIES.map((rarity,index) => {
        const start = maximum * config[rarity].minPercentage / 100;
        const end = index < RARITIES.length-1 ? maximum * config[RARITIES[index+1]].minPercentage / 100 : maximum;
        return { rarity, start, end, width: Math.max(0,end-start)/maximum*100, startExclusive: config[rarity].minPercentageExclusive === true, endExclusive: index < RARITIES.length-1 && end > start };
    });
    if (segments.some(segment => !Number.isFinite(segment.start) || !Number.isFinite(segment.end) || segment.start < 0 || segment.end < segment.start)) return null;
    return { maximum, segments };
};
