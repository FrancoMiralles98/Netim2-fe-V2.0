import type { BonusInItem, EquipType, GetEnchantBonusesResponse, InventoryItem } from "netim2-shared";
import { EnchantBonusCatalog } from "./EnchantBonusCatalog";
import { EnchantAddMaterial } from "./EnchantAddMaterial";
import { EnchantChangeMaterial } from "./EnchantChangeMaterial";
import { EnchantItemLevelPanel } from "./EnchantItemLevelPanel";
import { EnchantRarityPanel } from "./EnchantRarityPanel";
import type { EnchantAdditionGroup } from "../utils/enchant-addition";
import type { EnchantChangeGroup } from "../utils/enchant-change";
import { ItemLevelHelp } from "./ItemLevelHelp";
import { EquipmentDetailHelp } from "./EquipmentDetailHelp";
import { useState } from "react";
import "./enchant-bonus-panel.css";
import { ITEM_RARITY_COLORS } from "../../../shared/colors/item-rarity-colors";
import { EnchantBonusTier } from "./EnchantBonusTier";
import { EnchantItemBonus as ItemBonus } from "./EnchantItemBonus";
import { EnchantBonusLockPanel } from "./EnchantBonusLockPanel";
import type { EnchantLockMode } from "../hooks/useEnchantBonusLock";
import { EncantadorBonusReveal } from "../../../shared/animations";
import type { EnchantBonusReveal } from "../utils/enchant-bonus-reveal";

const BonusRows = ({ item, bonuses, catalog, slots, start = 1, showTiers = false, explainAddedBonus = false, reveal, onRevealComplete }: {
    item: EquipType;
    bonuses: BonusInItem[];
    catalog?: GetEnchantBonusesResponse;
    slots: number;
    start?: number;
    showTiers?: boolean;
    explainAddedBonus?: boolean;
    reveal?: EnchantBonusReveal | null;
    onRevealComplete?: (id: number) => void;
}) => (
    <ul className="enchant-equipment__rows">
        {Array.from({ length: Math.max(slots, bonuses.length) }, (_, index) => {
            const bonus = bonuses[index];
            const explainBonus = explainAddedBonus && showTiers && bonus !== undefined && bonus === item.explicitBonus.at(-1);
            const content = <>
                {showTiers && catalog && bonus?.category.type === "generic" && (
                    <EnchantBonusTier bonus={bonus} catalog={catalog} itemLv={item.itemLv} tutorial={explainBonus} />
                )}
                {bonus ? <ItemBonus item={item} bonus={bonus} tutorialTarget={explainBonus ? "enchant-added-name" : undefined} /> : <span className="w-full text-center text-[#a99a7d]">Bonus {index + start}</span>}
            </>;
            return (
                <li key={index} data-tutorial-target={explainBonus ? "enchant-added-bonus" : undefined} className="enchant-equipment__row">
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

export const EnchantBonusPanel = ({ item, bonuses, isPending, isRerollingItemLv, itemLvRevealId, onAddBonus, onChangeBonus, onRerollItemLv, onBonusLock, reveal, onRevealComplete }: {
    item: Extract<InventoryItem, { type: "equip" }>;
    bonuses: GetEnchantBonusesResponse;
    isPending: boolean;
    isRerollingItemLv: boolean;
    itemLvRevealId: number;
    onAddBonus: (group: EnchantAdditionGroup) => void;
    onChangeBonus: (group: EnchantChangeGroup) => void;
    onRerollItemLv: () => void;
    onBonusLock: (bonusRef: BonusInItem["bonusRef"], mode: EnchantLockMode) => void;
    reveal: EnchantBonusReveal | null;
    onRevealComplete: (id: number) => void;
}) => {
    const [section, setSection] = useState<"equipment" | "add" | "change" | "catalog" | "itemLv" | "lock" | "rarity">("equipment");
    const [category, setCategory] = useState<"explicit" | "implicit" | "6_7">("explicit");
    const implicitBonuses = section === "change"
        ? item.randomImplicitBonus
        : [...item.implicitBonus, ...item.randomImplicitBonus, ...item.corruptImplicitBonus];
    const explicitBonuses = [...item.explicitBonus, ...item.corruptExplicitBonus];
    const visibleReveal = reveal?.itemId === item.id && reveal.group === category ? reveal : null;
    const hasOffering = (section === "add" && category !== "implicit")
        || (section === "change" && (category !== "implicit" || item.randomImplicitBonus.length > 0));

    return (
        <section aria-label="Panel del Encantador" className="enchant-equipment">
            <div className="enchant-equipment__body">
                <nav aria-label="Secciones del encantador" className="enchant-equipment__nav">
                    <button type="button" data-tutorial-target={section !== "add" ? "enchant-add-tab" : undefined} aria-current={section === "add" ? "page" : undefined} className={section === "add" ? "enchant-equipment__nav-active" : undefined} onClick={() => {
                        setSection("add");
                        if (category === "implicit") setCategory("explicit");
                    }}>Añadir Bonus</button>
                    <button type="button" data-tutorial-target={section !== "change" ? "enchant-change-tab" : undefined} aria-current={section === "change" ? "page" : undefined} className={section === "change" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("change")}>Cambiar Bonus</button>
                    <button type="button" aria-current={section === "lock" ? "page" : undefined} className={section === "lock" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("lock")}>Bloqueo / Desbloqueo</button>
                    <button type="button" aria-current={section === "itemLv" ? "page" : undefined} className={section === "itemLv" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("itemLv")}>Cambiar ItemLv</button>
                    <hr className="enchant-equipment__nav-divider" />
                    <button type="button" data-tutorial-target={section === "equipment" ? "enchant-possible-bonuses" : undefined} aria-current={section === "catalog" ? "page" : undefined} className={section === "catalog" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("catalog")}>Posibles bonus</button>
                    <button type="button" aria-current={section === "rarity" ? "page" : undefined} className={section === "rarity" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("rarity")}>Rareza</button>
                    <button type="button" aria-current={section === "equipment" ? "page" : undefined} className={section === "equipment" ? "enchant-equipment__nav-active" : undefined} onClick={() => setSection("equipment")}>Equipo</button>
                </nav>
                {section === "rarity" ? <EnchantRarityPanel item={item} /> : section === "lock" ? <EnchantBonusLockPanel item={item} catalog={bonuses} isPending={isPending} onAction={onBonusLock} /> : section === "itemLv" ? <EnchantItemLevelPanel item={item} isPending={isPending} isRolling={isRerollingItemLv} revealId={itemLvRevealId} onReroll={onRerollItemLv} /> : section === "catalog" ? <EnchantBonusCatalog bonuses={bonuses} isSpecial={item.especial} itemLv={item.itemLv} /> : <div aria-label={section === "add" ? "Añadir bonus" : section === "change" ? "Cambiar bonus" : "Bonus del equipo"} className={`enchant-equipment__bonuses ${hasOffering ? "enchant-equipment__bonuses--offering" : ""}`}>
                    <div role="group" aria-label="Categoría de bonus" className="enchant-equipment__tabs" style={{ gridTemplateColumns: `repeat(${section === "add" ? 2 : 3}, minmax(0, 1fr))` }}>
                        {section !== "add" && <button type="button" aria-pressed={category === "implicit"} onClick={() => setCategory("implicit")}>Implícitos</button>}
                        <button type="button" data-tutorial-target={(section === "add" || section === "change") && category !== "explicit" ? "enchant-explicit" : undefined} aria-pressed={category === "explicit"} onClick={() => setCategory("explicit")}>Explícitos <span>{explicitBonuses.length}/5</span></button>
                        <button type="button" aria-pressed={category === "6_7"} onClick={() => setCategory("6_7")}>6 / 7</button>
                    </div>
                    <div aria-live="polite" className={`custom-scrollbar enchant-equipment__bonus-list ${category !== "implicit" || hasOffering ? "enchant-equipment__bonus-list--fixed" : ""} ${hasOffering ? "enchant-equipment__bonus-list--offering" : ""}`}>
                        {category === "explicit" && <BonusRows item={item} bonuses={explicitBonuses} catalog={bonuses} slots={5} showTiers explainAddedBonus={section === "add"} reveal={visibleReveal} onRevealComplete={onRevealComplete} />}
                        {section !== "add" && category === "implicit" && <>
                            <BonusRows item={item} bonuses={implicitBonuses} slots={0} reveal={section === "change" ? visibleReveal : null} onRevealComplete={onRevealComplete} />
                            {implicitBonuses.length === 0 && <p className="enchant-equipment__empty">{section === "change" ? "Sin bonus implícitos aleatorios" : "Sin bonus implícitos"}</p>}
                        </>}
                        {category === "6_7" && <BonusRows item={item} bonuses={item.bonus6_7} slots={2} start={6} reveal={visibleReveal} onRevealComplete={onRevealComplete} />}
                    </div>
                    {section === "add" && category !== "implicit" && <EnchantAddMaterial item={item} group={category} isPending={isPending} onAdd={() => onAddBonus(category)} />}
                    {section === "change" && (category !== "implicit" || item.randomImplicitBonus.length > 0) && <EnchantChangeMaterial item={item} group={category} isPending={isPending} onChange={() => onChangeBonus(category)} />}
                    {section === "equipment" && (
                        <dl data-tutorial-target="enchant-equipment-details" className="enchant-equipment__details">
                            <div data-tutorial-target="enchant-equipment-rarity">
                                <dt className="enchant-item-level__heading">Rareza <EquipmentDetailHelp kind="rarity" /></dt>
                                <dd className={item.rarity ? ITEM_RARITY_COLORS[item.rarity].text : "text-gray-400"}>{item.rarity ?? "Sin rareza"}</dd>
                            </div>
                            <div data-tutorial-target="enchant-equipment-level">
                                <dt className="enchant-item-level__heading">ItemLv <ItemLevelHelp /></dt>
                                <dd>{item.itemLv}</dd>
                            </div>
                            <div data-tutorial-target="enchant-equipment-type">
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
