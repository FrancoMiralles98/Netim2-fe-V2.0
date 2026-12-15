import type { InventoryItem, SellShopItemRequest } from "netim2-shared";

export const updateQuickSaleQuantity = (quantities: Readonly<Record<string,number>>, itemId: string, quantity: number) => {
    const next = {...quantities};
    if (quantity <= 0) delete next[itemId]; else next[itemId] = quantity;
    return next;
};

export const getQuickSaleSelection = (items: InventoryItem[], quantities: Readonly<Record<string, number>>) => {
    const entries: SellShopItemRequest = [];
    let total = 0;
    for (const item of items) {
        const selected = quantities[item.id];
        if (!Number.isSafeInteger(selected) || selected <= 0) continue;
        const available = item.type === "utility" ? item.cantidad : 1;
        const quantity = Math.min(selected, available);
        if (!Number.isSafeInteger(quantity) || quantity <= 0) continue;
        entries.push({ itemId: item.id, quantity });
        total += item.price * quantity;
    }
    return { entries, total, quantities: Object.fromEntries(entries.map(entry => [entry.itemId, entry.quantity ?? 1])) };
};

/** Revalidate the entire selection after entering the character mutation queue. */
export const isValidShopSale = (items: InventoryItem[], entries: SellShopItemRequest) => entries.length > 0
    && new Set(entries.map(entry => entry.itemId)).size === entries.length
    && entries.every(entry => {
        const item = items.find(item => item.id === entry.itemId), quantity = entry.quantity ?? 1;
        return item && Number.isSafeInteger(quantity) && quantity >= 1
            && quantity <= (item.type === "utility" ? item.cantidad : 1);
    });
