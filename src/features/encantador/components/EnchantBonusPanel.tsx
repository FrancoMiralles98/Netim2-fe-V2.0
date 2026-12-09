import type { BonusInItem, EquipType, GetEnchantBonusesResponse, InventoryItem } from "netim2-shared";
import { EnchantBonusCatalog } from "./EnchantBonusCatalog";
import { EnchantAddMaterial } from "./EnchantAddMaterial";
import { EnchantChangeMaterial } from "./EnchantChangeMaterial";
import type { EnchantAdditionGroup } from "../utils/enchant-addition";
import { ItemLevelHelp } from "./ItemLevelHelp";
import { EquipmentDetailHelp } from "./EquipmentDetailHelp";
import { useState } from "react";
import "./enchant-bonus-panel.css";
import { ITEM_RARITY_COLORS } from "../../../shared/colors/item-rarity-colors";
import { BONUS_TIER_COLORS } from "../../../shared/colors/bonus-tier-colors";
import { MiniTooltip } from "../../../shared/tooltip/components/MiniTooltip";
import { BonusSixSeven, CorruptExplicitBonuses, CorruptImplicitBonuses, ExplicitBonuses, ImplicitBonuses, RandomImplicitBonuses } from "../../inventory/components/EquipBonusGroups";
import { EncantadorBonusReveal } from "../../../shared/animations";
import type { EnchantBonusReveal } from "../utils/enchant-bonus-reveal";

const ItemBonus = ({ item, bonus }: { item: EquipType; bonus: BonusInItem }) => {
    const Group = item.implicitBonus.includes(bonus) ? ImplicitBonuses
        : item.randomImplicitBonus.includes(bonus) ? RandomImplicitBonuses
        : item.corruptImplicitBonus.includes(bonus) ? CorruptImplicitBonuses
        : item.corruptExplicitBonus.includes(bonus) ? CorruptExplicitBonuses
        : item.bonus6_7.includes(bonus) ? BonusSixSeven
        : ExplicitBonuses;
    return <Group bonuses={[bonus]} />;
};

const BonusRows = ({ item, bonuses, slots, start = 1, showTiers = false, reveal, onRevealComplete }: {
    item: EquipType;
    bonuses: BonusInItem[];
    slots: number;
    start?: number;
    showTiers?: boolean;
    reveal?: EnchantBonusReveal | null;
    onRevealComplete?: (id: number) => void;
}) => (
    <ul className="enchant-equipment__rows">
        {Array.from({ length: Math.max(slots, bonuses.length) }, (_, index) => {
            const bonus = bonuses[index];
            const content = <>
                {showTiers && bonus?.category.type === "generic" && (
                    <MiniTooltip text={`Bonus Tier ${bonus.category.tier}`} className="enchant-equipment__tier [&_[role=tooltip]]:left-0 [&_[role=tooltip]]:translate-x-0">
                        <span className={BONUS_TIER_COLORS[bonus.category.tier].text}>T{bonus.category.tier}</span>
                    </MiniTooltip>
                )}
                {bonus ? <ItemBonus item={item} bonus={bonus} /> : <span className="w-full text-center text-[#a99a7d]">Bonus {index + start}</span>}
            </>;
            return (
                <li key={index} className="enchant-equipment__row">
                    {bonus && reveal?.indices.includes(index) ? (
                        <EncantadorBonusReveal
                            key={reveal.id}
                            tier={bonus.category.type === "generic" ? bonus.category.tier : undefined}
                            onComplete={index === reveal.indices[reveal.indices.length - 1] ? () => onRevealComplete?.(reveal.id) : undefined}
                        >{content}</EncantadorBonusReveal>
                    ) : content}
                </li>
            );
        })}
    </ul>
);

export const EnchantBonusPanel = ({ item, bonuses, isPending, onAddBonus, onChangeBonus, reveal, onRevealComplete }: {
    item: Extract<InventoryItem, { type: "equip" }>;
    bonuses: GetEnchantBonusesResponse;
    isPending: boolean;
    onAddBonus: (group: EnchantAdditionGroup) => void;
    onChangeBonus: (group: EnchantAdditionGroup) => void;
    reveal: EnchantBonusReveal | null;
    onRevealComplete: (id: number) => void;
}) => {
    const [section, setSection] = useState<"equipment" | "add" | "change" | "catalog">("equipment");
    const [category, setCategory] = useState<"explicit" | "implicit" | "6_7">("explicit");
    const implicitBonuses = section === "change"
        ? item.randomImplicitBonus
        : [...item.implicitBonus, ...item.randomImplicitBonus, ...item.corruptImplicitBonus];
    const explicitBonuses = [...item.explicitBonus, ...item.corruptExplicitBonus];
    const visibleReveal = reveal?.itemId === item.id && reveal.group === category ? reveal : null;

    return (
        <section aria-label="Panel del Encantador" className="enchant-equipment">
            <div className="enchant-equipment__body">
                <nav aria-label="Secciones del encantador" className="enchant-equipment__nav">
                    <button type="button" aria-current={section === "equipment" ? "page" : undefined} className={section === "equipment" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("equipment")}>Equipo</button>
                    <button type="button" aria-current={section === "add" ? "page" : undefined} className={section === "add" ? "enchant-equipment__nav-active" : undefined} onClick={() => {
                        setSection("add");
                        if (category === "implicit") setCategory("explicit");
                    }}>Añadir</button>
                    <button type="button" aria-current={section === "change" ? "page" : undefined} className={section === "change" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("change")}>Cambiar</button>
                    <button type="button" aria-current={section === "catalog" ? "page" : undefined} className={section === "catalog" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("catalog")}>Posibles bonus</button>
                </nav>
                {section === "catalog" ? <EnchantBonusCatalog bonuses={bonuses} isSpecial={item.especial} itemLv={item.itemLv} /> : <div aria-label={section === "add" ? "Añadir bonus" : section === "change" ? "Cambiar bonus" : "Bonus del equipo"} className={`enchant-equipment__bonuses ${(section === "add" || section === "change") && category !== "implicit" ? "enchant-equipment__bonuses--offering" : ""}`}>
                    <div role="group" aria-label="Categoría de bonus" className="enchant-equipment__tabs" style={{ gridTemplateColumns: `repeat(${section === "add" ? 2 : 3}, minmax(0, 1fr))` }}>
                        {section !== "add" && <button type="button" aria-pressed={category === "implicit"} onClick={() => setCategory("implicit")}>Implícitos</button>}
                        <button type="button" aria-pressed={category === "explicit"} onClick={() => setCategory("explicit")}>Explícitos <span>{explicitBonuses.length}/5</span></button>
                        <button type="button" aria-pressed={category === "6_7"} onClick={() => setCategory("6_7")}>6 / 7</button>
                    </div>
                    <div aria-live="polite" className={`custom-scrollbar enchant-equipment__bonus-list ${category !== "implicit" ? "enchant-equipment__bonus-list--fixed" : ""} ${(section === "add" || section === "change") && category !== "implicit" ? "enchant-equipment__bonus-list--offering" : ""}`}>
                        {category === "explicit" && <BonusRows item={item} bonuses={explicitBonuses} slots={5} showTiers reveal={visibleReveal} onRevealComplete={onRevealComplete} />}
                        {section !== "add" && category === "implicit" && <>
                            <BonusRows item={item} bonuses={implicitBonuses} slots={0} />
                            {implicitBonuses.length === 0 && <p className="enchant-equipment__empty">{section === "change" ? "Sin bonus implícitos aleatorios" : "Sin bonus implícitos"}</p>}
                        </>}
                        {category === "6_7" && <BonusRows item={item} bonuses={item.bonus6_7} slots={2} start={6} reveal={visibleReveal} onRevealComplete={onRevealComplete} />}
                    </div>
                    {section === "add" && category !== "implicit" && <EnchantAddMaterial item={item} group={category} isPending={isPending} onAdd={() => onAddBonus(category)} />}
                    {section === "change" && category !== "implicit" && <EnchantChangeMaterial item={item} group={category} isPending={isPending} onChange={() => onChangeBonus(category)} />}
                    {section === "equipment" && (
                        <dl className="enchant-equipment__details">
                            <div>
                                <dt className="enchant-item-level__heading">Rareza <EquipmentDetailHelp kind="rarity" /></dt>
                                <dd className={item.rarity ? ITEM_RARITY_COLORS[item.rarity].text : "text-gray-400"}>{item.rarity ?? "Sin rareza"}</dd>
                            </div>
                            <div>
                                <dt className="enchant-item-level__heading">ItemLv <ItemLevelHelp /></dt>
                                <dd>{item.itemLv}</dd>
                            </div>
                            <div>
                                <dt className="enchant-item-level__heading">Tipo de equipo <EquipmentDetailHelp kind="type" /></dt>
                                <dd className={item.especial ? undefined : "text-white"}>
                                    {item.especial ? <span className="enchant-equipment__special-text">
                                        Especial
                                        <span className="enchant-equipment__special-sparkles" aria-hidden="true">
                                            {Array.from({ length: 6 }, (_, index) => <span key={index} />)}
                                        </span>
                                    </span> : "Normal"}
                                </dd>
                            </div>
                        </dl>
                    )}
                </div>}
            </div>
        </section>
    );
};
