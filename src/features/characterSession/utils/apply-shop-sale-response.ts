import type { CharacterSession, SellShopItemResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response.ts";

/** Aplica todas las ventas juntas; cada entrada contiene el mismo saldo final de yang. */
export const applyShopSaleResponseToCharacter = (character: CharacterSession, response: SellShopItemResponse): CharacterSession => {
    if (response.length === 0) return character;
    return {
        ...applyMergeInventoryResponseToCharacter(character, { updatedItems: response.flatMap(entry => entry.updatedItems) }),
        yang: response[0].yang,
    };
};
