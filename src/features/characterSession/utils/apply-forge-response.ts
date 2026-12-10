import type { CharacterSession, UpgradeForgeItemResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response";

export const applyForgeResponseToCharacter = (character: CharacterSession, response: UpgradeForgeItemResponse): CharacterSession => {
    const updated = applyMergeInventoryResponseToCharacter(character, response);
    return {
        ...updated,
        yang: response.yang,
        inventario: updated.inventario.map(item => item.id === response.item?.id ? response.item : item),
    };
};
