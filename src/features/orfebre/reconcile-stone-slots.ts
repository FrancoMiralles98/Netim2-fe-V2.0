import type { InsertStoneResponse, InventoryItem } from "netim2-shared";

/** Conserva las piedras pendientes sin ocupar la nueva ranura usada por el servidor. */
export const reconcileStoneSlots = (slots: Record<number, string>, attemptedSlot: number, response: InsertStoneResponse, inventory: InventoryItem[]) => {
    const changes = new Map(response.updatedItems.map(item => [item.id, item.cantidad ?? 0]));
    const next: Record<number, string> = {};
    const used = new Map<string, number>();
    for (const [slot, id] of Object.entries(slots)) {
        if (Number(slot) === attemptedSlot) continue;
        const stone = inventory.find(item => item.id === id && item.type === "utility" && item.type_utility === "piedra");
        if (!stone || stone.type !== "utility") continue;
        const quantity = changes.get(id) ?? stone.cantidad;
        if ((used.get(id) ?? 0) >= quantity) continue;
        const free = Array.from({ length: Math.min(6, response.item.slot) }, (_, index) => index).find(index => !response.item.piedras[index] && next[index] === undefined);
        if (free === undefined) break;
        next[free] = id;
        used.set(id, (used.get(id) ?? 0) + 1);
    }
    return next;
};
