import type { CharacterSession, MissionRewardUpdates } from "netim2-shared";
import { deserializeMissionProgress } from "./deserialize-mission-progress.ts";

/** Las respuestas por lote repiten el mismo snapshot; se aplica una sola vez, sin sumar cantidades. */
export const getMissionRewardUpdates = (response: unknown): MissionRewardUpdates | undefined => {
    if (Array.isArray(response)) {
        for (let index = response.length - 1; index >= 0; index--) {
            const updates = getMissionRewardUpdates(response[index]);
            if (updates) return updates;
        }
        return undefined;
    }
    return response && typeof response === "object" && "missionUpdates" in response
        ? response.missionUpdates as MissionRewardUpdates | undefined : undefined;
};

/** Aplicar después de la acción principal: changes contiene los valores finales confirmados por el servidor. */
export const applyMissionRewardUpdatesToCharacter = (character: CharacterSession, response: unknown): CharacterSession => {
    const updates = getMissionRewardUpdates(response);
    if (!updates) return character;
    return {
        ...character,
        ...updates.changes,
        mission_option: {
            ...character.mission_option,
            idMissionsDone: updates.idMissionsDone,
            missionsInProgress: updates.missionsInProgress.map(deserializeMissionProgress),
        },
    };
};

export const applyCharacterActionResponse = <T>(character: CharacterSession, response: T,
    applyAction: (character: CharacterSession, response: T) => CharacterSession): CharacterSession =>
    applyMissionRewardUpdatesToCharacter(applyAction(character, response), response);
