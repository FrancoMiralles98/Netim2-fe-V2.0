import type { CharacterSession, CleanStonesResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response";

export const applyStoneCleaningResponseToCharacter = (character: CharacterSession, response: CleanStonesResponse): CharacterSession => {
    const updated = applyMergeInventoryResponseToCharacter(character, response);
    return { ...updated, inventario: updated.inventario.map(item => item.id === response.item.id ? response.item : item) };
};
