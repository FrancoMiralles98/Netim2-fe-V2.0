import type { BonusInItem, EquipType } from "netim2-shared";
import { BonusSixSeven, CorruptExplicitBonuses, CorruptImplicitBonuses, ExplicitBonuses, ImplicitBonuses, RandomImplicitBonuses } from "../../inventory/components/EquipBonusGroups";

export const EnchantItemBonus = ({ item, bonus, tutorialTarget }: { item: EquipType; bonus: BonusInItem; tutorialTarget?: string }) => {
    const Group = item.implicitBonus.includes(bonus) ? ImplicitBonuses
        : item.randomImplicitBonus.includes(bonus) ? RandomImplicitBonuses
        : item.corruptImplicitBonus.includes(bonus) ? CorruptImplicitBonuses
        : item.corruptExplicitBonus.includes(bonus) ? CorruptExplicitBonuses
        : item.bonus6_7.includes(bonus) ? BonusSixSeven
        : ExplicitBonuses;
    return tutorialTarget ? <div data-tutorial-target={tutorialTarget}><Group bonuses={[bonus]} /></div> : <Group bonuses={[bonus]} />;
};
