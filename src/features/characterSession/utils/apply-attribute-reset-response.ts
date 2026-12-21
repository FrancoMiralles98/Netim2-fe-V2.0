import type { CharacterSession, ResetCharacterAttributeResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response";

export const applyAttributeResetResponseToCharacter = (character: CharacterSession, response: ResetCharacterAttributeResponse): CharacterSession => ({
    ...applyMergeInventoryResponseToCharacter(character, response),
    atributos: response.attributes,
    stats: response.stats,
    puntos_atributos: response.puntos_atributos,
});
