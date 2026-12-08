import type { GameConfigResponse } from "netim2-shared";

type ScalingConfig = GameConfigResponse["encantador"]["item_level_config"];

export const getItemLevelMultiplier = (itemLv: number, config: ScalingConfig) => itemLv <= 1
    ? config.min_multiplier
    : Math.max(config.min_multiplier, 1 + (itemLv - 100) * config.scaling_per_item_lv);

export const scaleBonusPreview = (value: number, multiplier: number) => {
    if (value === 0) return 0;
    const magnitude = Math.abs(value) * multiplier;
    return Math.sign(value) * Math.max(1, Math.floor(magnitude + Number.EPSILON * magnitude));
};
