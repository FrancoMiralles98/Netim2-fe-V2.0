import { useId, useRef, useState, type ReactNode } from "react";
import { IdItem, type CharacterSession, type ItemDTO } from "netim2-shared";
import { InventoryItemActionMenu } from "./InventoryItemActionMenu";
import { EquipItemDetails } from "./EquipItemDetails";
import { PotionItemDetails } from "./PotionItemDetails";
import { UtilityItemDetails } from "./UtilityItemDetails";
import { BuffItemDetails } from "./BuffItemDetails";
import { StoneItemDetails } from "./StoneItemDetails";
import { FishingRodItemDetails } from "./FishingRodItemDetails";
import { BaitItemDetails } from "./BaitItemDetails";
import { ItemQuantityPopover } from "./ItemQuantityPopover";
import { InventoryTooltipPortal } from "./InventoryTooltipPortal";

type CharacterRequirements = Pick<CharacterSession, "lv" | "raza">;

interface InventoryItemTooltipProps {
    item: ItemDTO;
    character?: CharacterRequirements;
    children: ReactNode;
    extraDetails?: ReactNode;
    showPrice?: boolean;
    showStock?: boolean;
    menuOpen?: boolean;
    suppressTooltip?: boolean;
    selectionMode?: boolean;
    selectionQuantity?: number;
    onToggleMenu?: () => void;
    onCloseMenu?: () => void;
    onMove?: () => void;
    onEquip?: () => void;
    onUnequip?: () => void;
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

export const InventoryItemTooltip = ({
    item,
    character,
    children,
    extraDetails,
    showPrice = true,
    showStock = true,
    menuOpen = false,
    suppressTooltip = false,
    selectionMode = false,
    selectionQuantity = 0,
    onToggleMenu,
    onCloseMenu,
    onMove,
    onEquip,
    onUnequip,
    onUse,
    onOpen,
    onOpenBulk,
    onSplit,
    onMerge,
    onDiscard,
    onSell,
    onForge,
    onGoldsmith,
    onEnchanter,
    onAddStone,
    splitDisabled,
    openBulkDisabled,
    quantityOpen = false,
    quantityAction,
    onConfirmQuantity,
    onCloseQuantity,
}: InventoryItemTooltipProps) => {
    const triggerRef = useRef<HTMLDivElement>(null);
    const tooltipId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const hasActions = Boolean(onToggleMenu && onCloseMenu && (onMove || onEquip || onUnequip || onUse || onOpen || onOpenBulk || onSplit || onMerge || onDiscard || onSell || onForge || onGoldsmith || onEnchanter || onAddStone));
    const hasDetails = item.type === "equip" || item.type === "utility";
    let tutorialTarget: string | undefined;
    if (!selectionMode && item.type === "equip") {
        if (onForge) tutorialTarget = "forge-equipment";
        else if (item.sub_type_equip === "arma") {
            if (onUnequip) tutorialTarget = "equipped-weapon";
            else if (onEquip && character && character.lv >= item.lvReq && (!item.restricted.length || item.restricted.includes(character.raza))) tutorialTarget = "inventory-weapon";
        }
    }

    const openTooltip = () => {
        if (!hasDetails || suppressTooltip) return;
        setIsOpen(true);
    };

    return (
        <>
            <div
                ref={triggerRef}
                data-tutorial-target={tutorialTarget}
                className="h-full w-full cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#e9cf99]"
                role={hasActions ? "button" : "group"}
                tabIndex={0}
                aria-label={selectionMode ? selectionQuantity > 0 ? `Quitar ${item.name} de la venta, ${selectionQuantity} unidades seleccionadas` : `Seleccionar ${item.name} para vender` : hasActions ? `Acciones de ${item.name}` : item.name}
                aria-pressed={selectionMode ? selectionQuantity > 0 : undefined}
                aria-haspopup={hasActions && !selectionMode ? "menu" : undefined}
                aria-expanded={hasActions && !selectionMode ? menuOpen : undefined}
                aria-describedby={isOpen && !suppressTooltip && hasDetails ? tooltipId : undefined}
                onMouseEnter={openTooltip}
                onMouseLeave={() => setIsOpen(false)}
                onFocus={openTooltip}
                onBlur={() => setIsOpen(false)}
                onClick={() => {
                    if (!hasActions) return;
                    setIsOpen(false);
                    onToggleMenu?.();
                }}
                onKeyDown={(event) => {
                    if (!hasActions) return;
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    setIsOpen(false);
                    onToggleMenu?.();
                }}
            >
                {children}
            </div>
            {menuOpen && hasActions && onCloseMenu && <InventoryItemActionMenu anchorRef={triggerRef} tutorialNetimFragment={item.idItem === IdItem.FRAGMENTO_SUPERFICIAL_NETIM} tutorialEquipment={item.type === "equip"} tutorialWeapon={item.type === "equip" && item.sub_type_equip === "arma"} onClose={onCloseMenu} onMove={onMove} onEquip={onEquip} onUnequip={onUnequip} onUse={onUse} onOpen={onOpen} onOpenBulk={onOpenBulk} onSplit={onSplit} onMerge={onMerge} onDiscard={onDiscard} onSell={onSell} onForge={onForge} onGoldsmith={onGoldsmith} onEnchanter={onEnchanter} onAddStone={onAddStone} splitDisabled={splitDisabled} openBulkDisabled={openBulkDisabled} />}
            {quantityOpen && quantityAction && item.type === "utility" && onConfirmQuantity && onCloseQuantity && (
                <ItemQuantityPopover
                    anchorRef={triggerRef}
                    maxQuantity={quantityAction === "split" ? item.cantidad - 1 : item.cantidad}
                    action={quantityAction}
                    saleUnitPrice={quantityAction === "sell" || quantityAction === "selectSale" ? item.price : undefined}
                    onConfirm={onConfirmQuantity}
                    onClose={onCloseQuantity}
                />
            )}
            {isOpen && !suppressTooltip && hasDetails && (
                <InventoryTooltipPortal anchorRef={triggerRef} id={tooltipId}>
                    {item.type === "equip" && <EquipItemDetails showPrice={showPrice} item={item} character={character} />}
                    {item.type === "utility" && item.type_utility === "poción" && <PotionItemDetails showStock={showStock} showPrice={showPrice} item={item} />}
                    {item.type === "utility" && item.type_utility === "buff" && <BuffItemDetails showStock={showStock} showPrice={showPrice} item={item} />}
                    {item.type === "utility" && item.type_utility === "piedra" && <StoneItemDetails showStock={showStock} showPrice={showPrice} item={item} />}
                    {item.type === "utility" && item.type_utility === "caña" && <FishingRodItemDetails showPrice={showPrice} item={item} />}
                    {item.type === "utility" && item.type_utility === "cebo" && <BaitItemDetails showStock={showStock} showPrice={showPrice} item={item} />}
                    {item.type === "utility" && item.type_utility !== "poción" && item.type_utility !== "buff" && item.type_utility !== "piedra" && item.type_utility !== "caña" && item.type_utility !== "cebo" && <UtilityItemDetails showStock={showStock} showPrice={showPrice} item={item} />}
                    {extraDetails}
                </InventoryTooltipPortal>
            )}
        </>
    );
};
