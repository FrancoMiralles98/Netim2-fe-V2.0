import type { CharacterSession, InsertStoneResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response";

export const applyStoneInsertionResponseToCharacter = (character: CharacterSession, response: InsertStoneResponse): CharacterSession => {
    const updated = applyMergeInventoryResponseToCharacter(character, response);
    return { ...updated, inventario: [...updated.inventario.filter(item => item.id !== response.item.id), response.item] };
};
