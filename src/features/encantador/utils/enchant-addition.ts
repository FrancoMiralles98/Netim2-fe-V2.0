import type { EnchantActionItemConfig, EnchantOperation, EquipType } from "netim2-shared";

export type EnchantAdditionGroup = "explicit" | "6_7";
export type EnchantAdditionOperation = Extract<EnchantOperation, "add_explicit" | "add_fifth" | "add_6_7">;

export const getEnchantAddition = (item: EquipType, group: EnchantAdditionGroup, actions: EnchantActionItemConfig) => {
    if (group === "6_7") {
        return item.bonus6_7.length >= 2 ? null : { operation: "add_6_7" as const, material: actions.add6_7 };
    }
    if (item.legendary || item.explicitBonus.length > actions.regularBonusLimit) return null;
    if (item.explicitBonus.length === actions.regularBonusLimit) {
        return { operation: "add_fifth" as const, material: actions.fifth };
    }
    return {
        operation: "add_explicit" as const,
        material: actions.add[item.lvReq <= actions.lowLevelMax ? "low" : "high"],
    };
};
