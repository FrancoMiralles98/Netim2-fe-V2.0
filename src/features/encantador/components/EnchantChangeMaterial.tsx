import type { EquipType } from "netim2-shared";
import { IdItem } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { EnchantMaterialOffering } from "./EnchantMaterialOffering";
import { getEnchantChange, type EnchantChangeGroup } from "../utils/enchant-change";

export const EnchantChangeMaterial = ({ item, group, isPending, onChange }: {
    item: EquipType;
    group: EnchantChangeGroup;
    isPending: boolean;
    onChange: () => void;
}) => {
    const { character, gameConfig } = useCharacterSession();
    const actions = gameConfig?.encantador.actions;
    if (!actions) return null;
    const bonuses = group === "implicit" ? item.randomImplicitBonus : group === "6_7" ? item.bonus6_7 : item.explicitBonus;
    if (!bonuses.length) return <p className="enchant-add-material__empty">El equipo no tiene bonus de este tipo para cambiar.</p>;
    if (group === "explicit" && item.legendary) return <p className="enchant-add-material__empty">Este equipo no admite cambiar bonus explícitos.</p>;
    const change = getEnchantChange(item, group, actions);
    if (!change) return null;
    const { material } = change;
    const owned = character?.inventario.reduce((total, entry) => total + (
        entry.idItem === material.idItem && entry.type === "utility" ? entry.cantidad : 0
    ), 0) ?? 0;

    return <EnchantMaterialOffering material={material} owned={owned} isPending={isPending} tutorialTarget={group === "explicit" && material.idItem === IdItem.MAGIA_VERDE ? "enchant-change-action" : undefined} label="Cambiar bonus" chance={100} onAction={onChange} />;
};
