import { useEffect, useState } from "react";
import { IdMissionsList, type CharacterSession, type MissionListEntry } from "netim2-shared";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { getCharacterMissionsRequest } from "../game/api/character-missions.services";

type TutorialMissionState = { status: "loading" | "error" } | { status: "ready"; mission?: MissionListEntry };

/** Consulta el progreso después de los cambios del personaje que afectan a estas guías. */
export const useTutorialMission = (character: CharacterSession, attemptId: string, isPaused: boolean, missionId = IdMissionsList.NOMBRE_TUTORIAL_1) => {
    const { runCharacterMutation, applyMissionListResponse } = useCharacterSession();
    const [state, setState] = useState<TutorialMissionState>({ status: "loading" });
    const [retryCount, setRetryCount] = useState(0);
    const equipment1 = character.equipo_1;
    const equipment2 = character.equipo_2;
    const equipment3 = character.equipo_3;
    const hp = character.stats.general.hp.actual;
    const characterId = character.id;
    const forgeInventory = missionId === IdMissionsList.NOMBRE_TUTORIAL_3 || missionId === IdMissionsList.NOMBRE_TUTORIAL_4 || missionId === IdMissionsList.NOMBRE_TUTORIAL_5 ? character.inventario : undefined;
    const speciality = missionId === IdMissionsList.NACE_UN_ESPECIALISTA ? character.especialidad : undefined;
    const skills = missionId === IdMissionsList.NACE_UN_ESPECIALISTA ? character.hab : undefined;
    const skillPoints = missionId === IdMissionsList.NACE_UN_ESPECIALISTA ? character.puntos_habilidad : undefined;
    const attributePoints = missionId === IdMissionsList.NOMBRE_TUTORIAL_2 ? character.puntos_atributos : undefined;
    const allocatedPoints = missionId === IdMissionsList.NOMBRE_TUTORIAL_2
        ? [character.atributos.VIT.lvPoints, character.atributos.STR.lvPoints, character.atributos.INT.lvPoints, character.atributos.DEX.lvPoints].join(",")
        : undefined;

    useEffect(() => {
        if (isPaused) return;
        const controller = new AbortController();
        const load = async () => {
            try {
                await runCharacterMutation(characterId, async () => {
                    if (controller.signal.aborted) return;
                    const response = await getCharacterMissionsRequest(characterId, controller.signal);
                    if (controller.signal.aborted) return;
                    applyMissionListResponse(characterId, response);
                    const mission = response.active.find(mission =>
                        mission.id === missionId && mission.progress?.attemptId === attemptId);
                    setState({ status: "ready", mission });
                });
            } catch {
                if (!controller.signal.aborted) setState({ status: "error" });
            }
        };
        void load();
        return () => controller.abort();
    }, [characterId, attemptId, missionId, equipment1, equipment2, equipment3, hp, attributePoints, allocatedPoints, forgeInventory, speciality, skills, skillPoints, isPaused, retryCount, runCharacterMutation, applyMissionListResponse]);

    return { state, retry: () => { setState({ status: "loading" }); setRetryCount(value => value + 1); } };
};
