import { useEffect, useRef, useState } from "react";
import type { MissionListEntry, MissionOwner } from "netim2-shared";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { acceptCharacterMissionRequest, claimCharacterMissionRequest, getCharacterMissionsRequest } from "../api/character-missions.services";

export type MissionListState =
    | { status: "loading" | "error" }
    | { status: "ready"; missions: MissionListEntry[] };

export const useCharacterMissions = (characterId: string, owner?: MissionOwner) => {
    const { showLoadingModal, closeLoadingModal, showErrorModal } = useModal();
    const { runCharacterMutation, applyMissionClaimResponse, applyMissionAcceptResponse, applyMissionListResponse } = useCharacterSession();
    const [state, setState] = useState<MissionListState>({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    const [isClaiming, setIsClaiming] = useState(false);
    const claimPending = useRef(false);
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        const controller = new AbortController();
        let pending = true;
        showLoadingModal("Obteniendo misiones...");

        const loadMissions = async () => {
            try {
                await runCharacterMutation(characterId, async () => {
                    if (controller.signal.aborted) return;
                    const response = await getCharacterMissionsRequest(characterId, controller.signal);
                    if (!controller.signal.aborted) {
                        applyMissionListResponse(characterId, response);
                        setState({ status: "ready", missions: owner ? response.available.filter(mission => mission.owner === owner) : response.active });
                    }
                });
            } catch {
                if (!controller.signal.aborted) setState({ status: "error" });
            } finally {
                pending = false;
                if (!controller.signal.aborted) closeLoadingModal();
            }
        };

        void loadMissions();
        return () => {
            mounted.current = false;
            controller.abort();
            if (pending) closeLoadingModal();
        };
    }, [attempt, characterId, owner, closeLoadingModal, showLoadingModal, runCharacterMutation, applyMissionListResponse]);

    const retry = () => {
        setState({ status: "loading" });
        setAttempt((current) => current + 1);
    };

    const claim = async (mission: MissionListEntry) => {
        const attemptId = mission.progress?.attemptId;
        if (mission.status !== "ready_to_claim" || !attemptId || claimPending.current) return;

        claimPending.current = true;
        setIsClaiming(true);
        showLoadingModal("Reclamando misión...");
        try {
            await runCharacterMutation(characterId, async () => {
                const response = await claimCharacterMissionRequest(characterId, { missionId: mission.id, attemptId });
                applyMissionClaimResponse(characterId, response);
            });
            retry();
        } catch (error) {
            showErrorModal(error);
        } finally {
            closeLoadingModal();
            claimPending.current = false;
            setIsClaiming(false);
        }
    };

    const accept = async (mission: MissionListEntry) => {
        if (!owner || mission.owner !== owner || mission.status !== "available" || claimPending.current) return;
        claimPending.current = true;
        setIsClaiming(true);
        showLoadingModal("Aceptando misión...");
        try {
            await runCharacterMutation(characterId, async () => {
                const response = await acceptCharacterMissionRequest(characterId, { missionId: mission.id });
                applyMissionAcceptResponse(characterId, response);
                if (mounted.current) setState(current => current.status === "ready"
                    ? { ...current, missions: current.missions.filter(entry => entry.id !== mission.id) } : current);
                try {
                    const missions = await getCharacterMissionsRequest(characterId, new AbortController().signal);
                    applyMissionListResponse(characterId, missions);
                    if (mounted.current) setState({ status: "ready", missions: missions.available.filter(entry => entry.owner === owner) });
                } catch {
                    if (mounted.current) {
                        setState({ status: "error" });
                        showErrorModal(new Error("La misión fue aceptada, pero no se pudo actualizar la lista. Reintentá obtener las misiones."));
                    }
                }
            });
        } catch (error) {
            showErrorModal(error);
        } finally {
            closeLoadingModal();
            claimPending.current = false;
            if (mounted.current) setIsClaiming(false);
        }
    };

    return { state, retry, claim, accept, isClaiming };
};
