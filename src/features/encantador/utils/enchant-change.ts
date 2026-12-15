import type { EnchantActionItemConfig, EnchantOperation, EquipType } from "netim2-shared";
import type { EnchantAdditionGroup } from "./enchant-addition";

export type EnchantChangeOperation = Extract<EnchantOperation, "change_explicit" | "change_6_7">;
export type EnchantChangeGroup = EnchantAdditionGroup | "implicit";

export const getEnchantChange = (item: EquipType, group: EnchantChangeGroup, actions: EnchantActionItemConfig) => {
    if (group === "implicit") {
        if (item.sub_type_equip !== "arma" || item.randomImplicitBonus.length === 0) return null;
        return { operation: "change_random_implicit" as const, material: actions.changeRandomImplicit[item.lvReq <= actions.lowLevelMax ? "low" : "high"] };
    }
    if (group === "6_7") {
        return item.bonus6_7.length === 0 ? null : { operation: "change_6_7" as const, material: actions.change6_7 };
    }
    if (item.legendary || item.explicitBonus.length === 0) return null;
    return {
        operation: "change_explicit" as const,
        material: actions.change[item.lvReq <= actions.lowLevelMax ? "low" : "high"],
    };
};
