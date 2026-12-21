import type { CharacterSession, ResetCharacterSpecialityResponse } from "netim2-shared";
import { applyMergeInventoryResponseToCharacter } from "./apply-merge-inventory-response";

export const applySpecialityResetResponseToCharacter = (character: CharacterSession, response: ResetCharacterSpecialityResponse): CharacterSession => {
    const updated = applyMergeInventoryResponseToCharacter(character, response);
    delete updated.especialidad;
    return {
        ...updated,
        hab: response.skills,
        puntos_habilidad: response.puntos_habilidad,
        stats: response.stats,
        atributos: response.attributes,
    };
};
