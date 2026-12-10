import type { CharacterSession, IdItemList, InventoryItem, PreviewForgeUpgradeResponse } from "netim2-shared";

export const countForgeMaterial = (inventory: InventoryItem[], idItem: IdItemList, targetId?: string): number =>
    inventory.reduce((total, entry) => total + (entry.id !== targetId && entry.idItem === idItem
        ? (entry.type === "utility" ? entry.cantidad : 1) : 0), 0);

export const hasForgeResources = (
    character: CharacterSession,
    targetId: string,
    preview: PreviewForgeUpgradeResponse,
    modifier?: { idItem: IdItemList; quantity: number },
): boolean => {
    if (character.yang < preview.yangCost) return false;
    const requirements = new Map<IdItemList, number>();
    for (const material of preview.materials) {
        const id = material.item.idItem;
        requirements.set(id, (requirements.get(id) ?? 0) + material.quantity);
    }
    if (modifier) requirements.set(modifier.idItem, (requirements.get(modifier.idItem) ?? 0) + modifier.quantity);
    return [...requirements].every(([id, quantity]) => countForgeMaterial(character.inventario, id, targetId) >= quantity);
};
