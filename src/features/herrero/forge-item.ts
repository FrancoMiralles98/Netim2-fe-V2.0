import type { ForgeInventoryItem, InventoryItem } from "netim2-shared";

export const isForgeItem = (item: InventoryItem): item is ForgeInventoryItem =>
    item.type === "equip" || (item.type === "utility" && item.type_utility === "piedra");

export const canForgeItem = (item: InventoryItem): item is ForgeInventoryItem =>
    isForgeItem(item)
    && item.upgradeLv < 9 && item.upgradeLv < item.upgradeMax
    && (item.type === "equip" || (!item.acc && item.cantidad === 1));
