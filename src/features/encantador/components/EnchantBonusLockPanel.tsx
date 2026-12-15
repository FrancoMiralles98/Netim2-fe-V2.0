import { useState } from "react";
import type { BonusInItem, EquipType, GetEnchantBonusesResponse } from "netim2-shared";
import type { EnchantLockMode } from "../hooks/useEnchantBonusLock";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { EnchantItemBonus } from "./EnchantItemBonus";
import { EnchantBonusTier } from "./EnchantBonusTier";
import { EnchantMaterialOffering } from "./EnchantMaterialOffering";
import { countLockedBonuses } from "../utils/count-locked-bonuses";

export const EnchantBonusLockPanel = ({ item, catalog, isPending, onAction }: {
    item: EquipType;
    catalog: GetEnchantBonusesResponse;
    isPending: boolean;
    onAction: (bonusRef: BonusInItem["bonusRef"], mode: EnchantLockMode) => void;
}) => {
    const [mode, setMode] = useState<EnchantLockMode>("lock");
    const [selectedRef, setSelectedRef] = useState<BonusInItem["bonusRef"] | null>(null);
    const { character, gameConfig } = useCharacterSession();
    const selected = item.explicitBonus.find(bonus => bonus.bonusRef === selectedRef);
    const maxLocks = gameConfig?.encantador.max_locked_explicit_bonuses;
    const atLockLimit = mode === "lock" && maxLocks !== undefined && countLockedBonuses(item.explicitBonus) >= maxLocks;
    const canAct = !atLockLimit && !!selected && (selected.blocked === true) !== (mode === "lock");
    const material = gameConfig?.encantador.actions[mode === "lock" ? "lockBonus" : "unlockBonus"];
    const owned = character?.inventario.reduce((total, entry) => total + (
        entry.type === "utility" && entry.idItem === material?.idItem ? entry.cantidad : 0
    ), 0) ?? 0;

    return <div className="enchant-equipment__bonuses enchant-equipment__bonuses--offering enchant-lock">
        <div role="group" aria-label="Acción de bloqueo" className="enchant-equipment__tabs enchant-lock__tabs">
            {(["lock", "unlock"] as const).map(option => <button key={option} type="button" disabled={isPending} aria-pressed={mode === option} onClick={() => { setMode(option); setSelectedRef(null); }}>
                {option === "lock" ? "Bloqueo de Bonus" : "Desbloqueo de Bonus"}
            </button>)}
        </div>
        <ul className="enchant-equipment__rows enchant-equipment__bonus-list enchant-equipment__bonus-list--fixed enchant-equipment__bonus-list--offering">
            {Array.from({ length: Math.max(5, item.explicitBonus.length) }, (_, index) => {
                const bonus = item.explicitBonus[index];
                const eligible = !atLockLimit && !!bonus && (bonus.blocked === true) !== (mode === "lock");
                const pairedSelection = (selectedRef === "media" || selectedRef === "habilidad")
                    && (bonus?.bonusRef === "media" || bonus?.bonusRef === "habilidad");
                const highlighted = canAct && (selectedRef === bonus?.bonusRef || pairedSelection);
                return <li key={bonus?.bonusRef ?? index} className="enchant-equipment__row">
                    {bonus ? <>
                        {bonus.category.type === "generic" && <EnchantBonusTier bonus={bonus} catalog={catalog} itemLv={item.itemLv} />}
                        <button type="button" className="enchant-lock__bonus" disabled={isPending || !eligible} aria-pressed={highlighted} onClick={() => setSelectedRef(bonus.bonusRef)}>
                            <EnchantItemBonus item={item} bonus={bonus} />
                        </button>
                    </> : <span className="text-[#a99a7d]">Bonus {index + 1}</span>}
                </li>;
            })}
        </ul>
        <p className={`enchant-lock__hint ${atLockLimit ? "enchant-lock__hint--limit" : ""}`} role={atLockLimit ? "status" : undefined}>{atLockLimit
            ? "Se alcanzó el límite de bloqueos."
            : canAct ? "Bonus seleccionado." : `Seleccioná un bonus ${mode === "lock" ? "sin bloquear" : "bloqueado"} para ${mode === "lock" ? "bloquearlo" : "desbloquearlo"}.`}</p>
        {material ? <EnchantMaterialOffering material={material} owned={owned} isPending={isPending} label={mode === "lock" ? "Bloquear bonus" : "Desbloquear bonus"} chance={100} onAction={canAct && selected ? () => onAction(selected.bonusRef, mode) : undefined} /> : <p className="enchant-equipment__empty">Material de la acción no disponible.</p>}
    </div>;
};
