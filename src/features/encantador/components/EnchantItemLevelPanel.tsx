import { ItemLevelHelp } from "./ItemLevelHelp";
import type { EquipType } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { EnchantMaterialOffering } from "./EnchantMaterialOffering";
import { getItemLevelMultiplier } from "../utils/item-level-preview";
import { EncantadorItemLevelRoll } from "../../../shared/animations";

export const EnchantItemLevelPanel = ({ item, isPending, isRolling, revealId, onReroll }: { item: EquipType; isPending: boolean; isRolling: boolean; revealId: number; onReroll: () => void }) => {
    const { character, gameConfig } = useCharacterSession();
    const material = gameConfig?.encantador.actions.rerollItemLv;
    const scaling = gameConfig?.encantador.item_level_config;
    const bonusPower = scaling ? Number((getItemLevelMultiplier(item.itemLv, scaling) * 100).toFixed(1)) : null;
    const powerColor = bonusPower !== null && bonusPower >= 80 ? "text-green-400"
        : bonusPower !== null && bonusPower >= 66 ? "text-yellow-300" : "text-red-400";
    const owned = material ? character?.inventario.reduce((total, entry) => total + (
        entry.type === "utility" && entry.idItem === material.idItem ? entry.cantidad : 0
    ), 0) ?? 0 : 0;
    return (
        <section aria-label="ItemLv del equipo" aria-busy={isPending} className="enchant-equipment__bonuses">
            <div className="flex min-h-0 flex-1 items-center justify-center text-center">
                <div>
                    <h3 className="enchant-item-level__heading text-[14px]">ItemLv <ItemLevelHelp /></h3>
                    <p className="mt-3 font-serif text-[36px] leading-none text-[#ffe1a3]"><EncantadorItemLevelRoll value={item.itemLv} active={isRolling} revealId={revealId} /></p>
                    <p aria-live="polite" className="mt-5 text-[13px] text-[#cfb98b]">
                        Poder de los bonus: <span className={isRolling || bonusPower === null ? "text-neutral-400" : powerColor}>{isRolling ? "Calculando…" : bonusPower === null ? "No disponible" : `${bonusPower.toLocaleString("es-AR")}%`}</span>
                    </p>
                </div>
            </div>
            {material && <EnchantMaterialOffering material={material} owned={owned} isPending={isPending} label="Cambiar ItemLv" chance={100} onAction={onReroll} />}
        </section>
    );
};
