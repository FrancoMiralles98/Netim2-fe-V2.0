import type { EnchantItemResponse, EquipType } from "netim2-shared";
import type { EnchantChangeGroup } from "./enchant-change";

export interface EnchantBonusReveal {
    id: number;
    itemId: string;
    group: EnchantChangeGroup;
    indices: number[];
}

/** Uses the confirmed result, not differences in rolls: identical rerolls still reveal. */
export const getEnchantBonusReveal = (before: EquipType, response: EnchantItemResponse, id: number): EnchantBonusReveal | null => {
    if (response.outcome !== "success") return null;
    const group = response.operation === "change_random_implicit" ? "implicit"
        : response.operation === "add_6_7" || response.operation === "change_6_7" ? "6_7" : "explicit";
    const previous = group === "implicit" ? before.randomImplicitBonus : group === "6_7" ? before.bonus6_7 : before.explicitBonus;
    const next = group === "implicit" ? response.item.randomImplicitBonus : group === "6_7" ? response.item.bonus6_7 : response.item.explicitBonus;
    const changing = response.operation === "change_explicit" || response.operation === "change_6_7" || response.operation === "change_random_implicit";
    const indices = next.map((_, index) => index).filter(index => changing || index >= previous.length);
    return indices.length ? { id, itemId: response.item.id, group, indices } : null;
};
