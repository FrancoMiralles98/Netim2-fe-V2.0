import type { IdItemList, InventoryItem } from "netim2-shared";

export const findInventoryItem = (items: readonly InventoryItem[], idItem: IdItemList, quantity = 1) =>
    items.find(item => item.idItem === idItem && (item.type === "utility" ? item.cantidad : 1) >= quantity);
