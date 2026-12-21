import type { EquipType } from "netim2-shared";
import { IdItem } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { getEnchantAddition, type EnchantAdditionGroup } from "../utils/enchant-addition";
import { EnchantMaterialOffering } from "./EnchantMaterialOffering";

export const EnchantAddMaterial = ({ item, group, isPending, onAdd }: {
    item: EquipType;
    group: EnchantAdditionGroup;
    isPending: boolean;
    onAdd: () => void;
}) => {
    const { character, gameConfig } = useCharacterSession();
    const actions = gameConfig?.encantador.actions;
    if (!actions) return null;

    const isSixSeven = group === "6_7";
    const full = isSixSeven ? item.bonus6_7.length >= 2 : item.explicitBonus.length >= actions.regularBonusLimit + 1;
    if (full) return <p className="enchant-add-material__empty">El equipo ya tiene todos los bonus {isSixSeven ? "6 / 7" : "explícitos"}.</p>;

    const addition = getEnchantAddition(item, group, actions);
    if (!addition) return <p className="enchant-add-material__empty">Este equipo no admite añadir bonus de este tipo.</p>;
    const { material } = addition;
    const owned = character?.inventario.reduce((total, entry) => total + (
        entry.idItem === material.idItem && entry.type === "utility" ? entry.cantidad : 0
    ), 0) ?? 0;

    return <EnchantMaterialOffering material={material} owned={owned} isPending={isPending} tutorialTarget={group === "explicit" && material.idItem === IdItem.FUERZA_VERDE ? "enchant-add-action" : undefined} label="Añadir bonus" chance={actions.additionSuccessChance} onAction={onAdd} />;
};
