import type { AcceptMissionResponse, CharacterSession, MissionListResponse } from "netim2-shared";
import { deserializeMissionProgress } from "./deserialize-mission-progress.ts";
import { applyMissionRewardUpdatesToCharacter } from "./apply-mission-reward-updates.ts";
export { deserializeMissionProgress } from "./deserialize-mission-progress.ts";

export const applyMissionAcceptToCharacter = (character: CharacterSession, response: AcceptMissionResponse): CharacterSession => {
    const { mission } = response;
    if (!mission.progress) return applyMissionRewardUpdatesToCharacter(character, response);
    return applyMissionRewardUpdatesToCharacter({
        ...character,
        mission_option: {
            ...character.mission_option,
            missionsInProgress: [
                ...character.mission_option.missionsInProgress.filter(progress => progress.missionId !== mission.id),
                deserializeMissionProgress(mission.progress),
            ],
        },
    }, response);
};

export const applyMissionListToCharacter = (character: CharacterSession, response: MissionListResponse): CharacterSession => applyMissionRewardUpdatesToCharacter({
    ...character,
    mission_option: {
        ...character.mission_option,
        idMissionsDone: response.idMissionsDone,
        missionsInProgress: response.active.flatMap(mission => mission.progress ? [deserializeMissionProgress(mission.progress)] : []),
    },
}, response);
