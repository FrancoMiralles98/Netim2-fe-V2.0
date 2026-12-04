import type { CharacterSession, ExtractStoneResponse } from "netim2-shared";
import { applySplitInventoryResponseToCharacter } from "./apply-split-inventory-response";

export const applyStoneExtractionResponseToCharacter = (character: CharacterSession, response: ExtractStoneResponse): CharacterSession => {
    const updated = applySplitInventoryResponseToCharacter(character, response);
    return { ...updated, inventario: updated.inventario.map(item => item.id === response.item.id ? response.item : item) };
};
