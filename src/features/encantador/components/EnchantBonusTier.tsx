import type { BonusInItem, GetEnchantBonusesResponse } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { BONUS_TIER_COLORS } from "../../../shared/colors/bonus-tier-colors";
import { MiniTooltip } from "../../../shared/tooltip/components/MiniTooltip";
import { getBonusRollPercentage } from "../utils/bonus-roll-percentage";
import { EncantadorBonusLock } from "../../../shared/animations/encantador-animations/bonus-lock/EncantadorBonusLock";

export const EnchantBonusTier = ({ bonus, catalog, itemLv, tutorial = false }: { bonus: BonusInItem; catalog: GetEnchantBonusesResponse; itemLv: number; tutorial?: boolean }) => {
    const { gameConfig } = useCharacterSession();
    if (bonus.category.type !== "generic") return null;
    const percentage = getBonusRollPercentage(bonus, catalog, itemLv, gameConfig?.encantador.item_level_config);
    const explanation = percentage === "(-)" ? "Bonus negativo." : percentage === null ? "Máximo no disponible." : "Valor del bonus respecto al máximo de su tier para este ItemLv.";
    return (
        <MiniTooltip text={`Bonus Tier ${bonus.category.tier}. ${explanation}`} className="enchant-equipment__tier whitespace-nowrap [&_[role=tooltip]]:left-0 [&_[role=tooltip]]:translate-x-0">
            <span data-tutorial-target={tutorial ? "enchant-added-tier" : undefined} className={BONUS_TIER_COLORS[bonus.category.tier].text}>T{bonus.category.tier}</span>
            {percentage && <span data-tutorial-target={tutorial ? "enchant-added-percentage" : undefined} className="ml-1 text-[#999999]">{percentage}</span>}
            <EncantadorBonusLock blocked={bonus.blocked === true} />
        </MiniTooltip>
    );
};
