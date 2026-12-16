import type { AcceptMissionResponse, CharacterSession, MissionListResponse, MissionProgressResponse } from "netim2-shared";

export const deserializeMissionProgress = ({ startedAt, expiresAt, completedAt, ...progress }: MissionProgressResponse) => ({
    ...progress,
    startedAt: new Date(startedAt),
    ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}),
    ...(completedAt ? { completedAt: new Date(completedAt) } : {}),
});

export const applyMissionAcceptToCharacter = (character: CharacterSession, { mission }: AcceptMissionResponse): CharacterSession => {
    if (!mission.progress) return character;
    return {
        ...character,
        mission_option: {
            ...character.mission_option,
            missionsInProgress: [
                ...character.mission_option.missionsInProgress.filter(progress => progress.missionId !== mission.id),
                deserializeMissionProgress(mission.progress),
            ],
        },
    };
};

export const applyMissionListToCharacter = (character: CharacterSession, response: MissionListResponse): CharacterSession => ({
    ...character,
    mission_option: {
        ...character.mission_option,
        idMissionsDone: response.idMissionsDone,
        missionsInProgress: response.active.flatMap(mission => mission.progress ? [deserializeMissionProgress(mission.progress)] : []),
    },
});
