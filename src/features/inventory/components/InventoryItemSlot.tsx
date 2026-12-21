import type { CharacterSession, InventoryItem } from "netim2-shared";
import { INVENTORY_SLOT_SIZE } from "../inventory.constants";
import { InventoryItemTooltip } from "./InventoryItemTooltip";
import { InventoryItemVisual } from "./InventoryItemVisual";

interface InventoryItemSlotProps {
    tutorialTargets?: string;
    item: InventoryItem;
    character: Pick<CharacterSession, "lv" | "raza">;
    menuOpen: boolean;
    suppressTooltip: boolean;
    selectionMode?: boolean;
    saleQuantity?: number;
    onToggleMenu: () => void;
    onCloseMenu: () => void;
    onMove: () => void;
    onEquip?: () => void;
    onUse?: () => void;
    onOpen?: () => void;
    onOpenBulk?: () => void;
    onSplit?: () => void;
    onMerge?: () => void;
    onDiscard?: () => void;
    onSell?: () => void;
    onForge?: () => void;
    onGoldsmith?: () => void;
    onEnchanter?: () => void;
    onAddStone?: () => void;
    splitDisabled?: boolean;
    openBulkDisabled?: boolean;
    quantityOpen?: boolean;
    quantityAction?: "use" | "split" | "openBulk" | "sell" | "selectSale";
    onConfirmQuantity?: (quantity: number) => void;
    onCloseQuantity?: () => void;
}

export const InventoryItemSlot = ({ item, tutorialTargets, character, menuOpen, suppressTooltip, selectionMode = false, saleQuantity = 0, onToggleMenu, onCloseMenu, onMove, onEquip, onUse, onOpen, onOpenBulk, onSplit, onMerge, onDiscard, onSell, onForge, onGoldsmith, onEnchanter, onAddStone, splitDisabled, openBulkDisabled, quantityOpen, quantityAction, onConfirmQuantity, onCloseQuantity }: InventoryItemSlotProps) => {

    return (
        <div
            className="absolute z-10 flex items-center justify-center"
            data-tutorial-target={tutorialTargets}
            style={{
                top: item.position.row * INVENTORY_SLOT_SIZE,
                left: item.position.col * INVENTORY_SLOT_SIZE,
                width: item.size.cols * INVENTORY_SLOT_SIZE,
                height: item.size.rows * INVENTORY_SLOT_SIZE,
            }}
        >
            <InventoryItemTooltip
                item={item}
                character={character}
                menuOpen={menuOpen}
                suppressTooltip={suppressTooltip}
                selectionMode={selectionMode}
                selectionQuantity={saleQuantity}
                onToggleMenu={onToggleMenu}
                onCloseMenu={onCloseMenu}
                onMove={onMove}
                onEquip={onEquip}
                onUse={onUse}
                onOpen={onOpen}
                onOpenBulk={onOpenBulk}
                onSplit={onSplit}
                onMerge={onMerge}
                onDiscard={onDiscard}
                onSell={onSell}
                onForge={onForge}
                onGoldsmith={onGoldsmith} onEnchanter={onEnchanter}
                onAddStone={onAddStone}
                splitDisabled={splitDisabled}
                openBulkDisabled={openBulkDisabled}
                quantityOpen={quantityOpen}
                quantityAction={quantityAction}
                onConfirmQuantity={onConfirmQuantity}
                onCloseQuantity={onCloseQuantity}
            >
                <InventoryItemVisual item={item} />
                {saleQuantity > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-[2px] bg-[#d6a948]/35 shadow-[inset_0_0_0_1px_#e9c675aa]">
                    {item.type === "utility" && item.maxCantidad > 1 && item.cantidad > 1 && <span className="font-sans text-[16px] leading-none font-bold text-red-500 [text-shadow:0_1px_2px_#000,0_0_3px_#000]">{saleQuantity}</span>}
                </span>}
            </InventoryItemTooltip>
            {item.type === "equip" && item.slot > item.piedras.length && (
                <span data-tutorial-target="goldsmith-inventory-slot-equipment" aria-hidden="true" className="pointer-events-none absolute inset-0" />
            )}
        </div>
    );
};
