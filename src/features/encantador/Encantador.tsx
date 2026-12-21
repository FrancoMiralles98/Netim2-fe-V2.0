import type { BonusInItem, CharacterSession, InventoryItem } from "netim2-shared";
import { useEffect, useRef, useState } from "react";
import { EncantadorRarityAura, EncantadorItemLevitation } from "../../shared/animations";
import { Inventory } from "../inventory/Inventory";
import { InventoryItemTooltip } from "../inventory/components/InventoryItemTooltip";
import { InventoryItemVisual } from "../inventory/components/InventoryItemVisual";
import { useEnchantBonuses } from "./hooks/useEnchantBonuses";
import { EnchantBonusPanel } from "./components/EnchantBonusPanel";
import { useAddEnchantBonus } from "./hooks/useAddEnchantBonus";
import { useChangeEnchantBonus } from "./hooks/useChangeEnchantBonus";
import { useRerollItemLv } from "./hooks/useRerollItemLv";
import { useEnchantBonusLock, type EnchantLockMode } from "./hooks/useEnchantBonusLock";
import { SpeechBubble } from "../../shared/speech-bubble/SpeechBubble";
import { getEncantadorAdditionComment, getEncantadorPlacementComment, getEncantadorRarityChangeComment, getEncantadorWelcomeComment } from "./encantador-comments";
import type { EnchantChangeGroup } from "./utils/enchant-change";
import { NpcMissionsButton } from "../game/components/missions/NpcMissionsButton";
import "./encantador.css";

interface EncantadorProps {
    character: CharacterSession;
    onBusyChange?: (busy: boolean) => void;
}

export const Encantador = ({ character, onBusyChange }: EncantadorProps) => {
    const [comment, setComment] = useState<{ id: number; characterId: string; text: string } | null>(() => ({
        id: 0, characterId: character.id, text: getEncantadorWelcomeComment(),
    }));
    const commentSequence = useRef(0);
    const { selection, isPending: isLoadingBonuses, selectItem, clear } = useEnchantBonuses(character.id);
    const { addBonus, isPending: isAddingBonus, reveal: addReveal, finishReveal: finishAddReveal } = useAddEnchantBonus(character.id);
    const { changeBonus, isPending: isChangingBonus, reveal: changeReveal, finishReveal: finishChangeReveal } = useChangeEnchantBonus(character.id);
    const { rerollItemLv, isPending: isRerollingItemLv, revealId: itemLvRevealId } = useRerollItemLv(character.id);
    const { setBonusLock, isPending: isLockingBonus } = useEnchantBonusLock(character.id);
    const isPending = isLoadingBonuses || isAddingBonus || isChangingBonus || isRerollingItemLv || isLockingBonus;
    useEffect(() => {
        onBusyChange?.(isPending);
        return () => onBusyChange?.(false);
    }, [isPending, onBusyChange]);
    const selectedItem = character.inventario.find(
        (item): item is Extract<InventoryItem, { type: "equip" }> => item.id === selection?.itemId && item.type === "equip",
    );
    const scale = selectedItem ? Math.min(1, 112 / (selectedItem.size.rows * 32), 48 / (selectedItem.size.cols * 32)) : 1;

    const placeItem = async (item: Extract<InventoryItem, { type: "equip" }>) => {
        if (isPending) return;
        setComment(null);
        const placed = await selectItem(item);
        if (!placed) return;
        const text = getEncantadorPlacementComment(item.rarity);
        if (!text) return;
        commentSequence.current += 1;
        setComment({ id: commentSequence.current, characterId: character.id, text });
    };

    const enchant = async (operation: "add" | "change", group: EnchantChangeGroup) => {
        if (!selectedItem || isPending) return;
        const previousRarity = selectedItem.rarity;
        setComment(null);
        const response = operation === "add" && group !== "implicit"
            ? await addBonus(selectedItem.id, group)
            : operation === "change" ? await changeBonus(selectedItem.id, group) : undefined;
        if (!response) return;
        const text = operation === "add"
            ? getEncantadorAdditionComment(response.outcome, previousRarity, response.item.rarity)
            : response.outcome === "success" ? getEncantadorRarityChangeComment(previousRarity, response.item.rarity) : null;
        if (!text) return;
        commentSequence.current += 1;
        setComment({ id: commentSequence.current, characterId: character.id, text });
    };

    const changeBonusLock = async (bonusRef: BonusInItem["bonusRef"], mode: EnchantLockMode) => {
        if (!selectedItem || isPending) return;
        setComment(null);
        const response = await setBonusLock(selectedItem.id, bonusRef, mode);
        if (!response) return;
        setComment({ id: ++commentSequence.current, characterId: character.id, text: mode === "lock"
            ? "Listo. El bonus quedó protegido para los próximos cambios."
            : "El bonus está desbloqueado y puede volver a cambiarse." });
    };

    const changeItemLv = async () => {
        if (!selectedItem || isPending) return;
        setComment(null);
        const response = await rerollItemLv(selectedItem.id);
        if (!response) return;
        commentSequence.current += 1;
        const text = response.item.itemLv === response.previousItemLv
            ? `El ItemLv volvió a salir en ${response.item.itemLv}. La magia también sabe repetir.`
            : `Listo. El ItemLv pasó de ${response.previousItemLv} a ${response.item.itemLv}.`;
        setComment({ id: commentSequence.current, characterId: character.id, text });
    };

    return (
    <section
        aria-label="Encantador"
        aria-busy={isPending}
        className="relative aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: character.reino ? `url('/game/modal-${character.reino}-rectangular.png')` : undefined }}
    >
        <div className="absolute inset-[5%] grid place-items-center" inert={isPending}>
            <div className="relative w-full">
                <img
                    src="/encantador/encantador.png"
                    alt="Taller del encantador con su pedestal y libros de magia"
                    className="block h-auto w-full"
                />
                <NpcMissionsButton character={character} owner="encantador" npcName="El Encantador" disabled={isPending} />
                {!isPending && comment?.characterId === character.id && (
                    <div className="encantador-comment">
                        <SpeechBubble key={comment.id} durationMs={10_000}>{comment.text}</SpeechBubble>
                    </div>
                )}
                {selectedItem && (
                    <div
                        className="absolute top-[10%] left-[19%] flex h-[19%] w-[5%] -translate-x-1/2 items-center justify-center font-sans"
                    >
                        <div style={{ width: selectedItem.size.cols * 32 * scale, height: selectedItem.size.rows * 32 * scale }}>
                            <EncantadorItemLevitation key={selectedItem.id}>
                                <InventoryItemTooltip item={selectedItem}>
                                    <button
                                        type="button"
                                        aria-label="Retirar del Encantador"
                                        title="Retirar del Encantador"
                                        onClick={clear}
                                        disabled={isPending}
                                        className="block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                                    >
                                        <EncantadorRarityAura rarity={selectedItem.rarity} referenceHeight={112}>
                                            <InventoryItemVisual item={selectedItem} showIndicators={false} />
                                        </EncantadorRarityAura>
                                    </button>
                                </InventoryItemTooltip>
                            </EncantadorItemLevitation>
                        </div>
                    </div>
                )}
                {selectedItem && selection && <EnchantBonusPanel key={selectedItem.id} item={selectedItem} bonuses={selection.bonuses} isPending={isPending} isRerollingItemLv={isRerollingItemLv} itemLvRevealId={itemLvRevealId} reveal={addReveal ?? changeReveal} onRevealComplete={id => { if (addReveal) finishAddReveal(id); else finishChangeReveal(id); }} onAddBonus={group => { void enchant("add", group); }} onChangeBonus={group => { void enchant("change", group); }} onRerollItemLv={() => { void changeItemLv(); }} onBonusLock={(bonusRef, mode) => { void changeBonusLock(bonusRef, mode); }} />}
                <div
                    role="region"
                    aria-label="Inventario del personaje"
                    className="absolute top-[63%] right-[3%] bottom-[3%] left-[3%] flex items-center justify-center font-sans"
                >
                    <Inventory
                        items={character.inventario}
                        character={character}
                        onEnchanter={item => { void placeItem(item); }}
                        isShopPending={isPending}
                        hiddenItemIds={selectedItem ? [selectedItem.id] : []}
                    />
                </div>
            </div>
        </div>
    </section>
    );
};
