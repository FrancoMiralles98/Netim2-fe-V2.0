import type { BonusInItem, GameConfigResponse, GetEnchantBonusesResponse } from "netim2-shared";
import { getItemLevelMultiplier, scaleBonusPreview } from "./item-level-preview";

export const getBonusRollPercentage = (
    bonus: BonusInItem,
    catalog: GetEnchantBonusesResponse,
    itemLv: number,
    scaling: GameConfigResponse["encantador"]["item_level_config"] | undefined,
): string | null => {
    const value = typeof bonus.bonusValue === "number" ? bonus.bonusValue : bonus.bonusValue.max;
    const negative = typeof bonus.bonusValue === "number" ? value < 0 : bonus.bonusValue.min < 0 || value < 0;
    if (negative) return "(-)";
    if (bonus.category.type !== "generic" || !scaling || !Number.isFinite(value)) return null;
    const definition = catalog.tiers[bonus.category.tier]?.find(entry => entry.bonus_ref_name === bonus.bonusRef);
    if (!definition) return null;
    const maximum = scaleBonusPreview(definition.values.max, getItemLevelMultiplier(itemLv, scaling));
    if (!Number.isFinite(maximum) || maximum <= 0) return null;
    const percent = (value / maximum * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 });
    return `(${percent}%)`;
};
