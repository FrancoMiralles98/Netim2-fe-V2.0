import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterSession, CleanStonesRequest, CleanStonesResponse, ExtractStoneRequest, ExtractStoneResponse, PiedrasInItem } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { findInventoryItem } from "../../../shared/utils/find-inventory-item";
import { cleanStonesRequest, extractStoneRequest } from "../api/orfebre.services";

type StoneAction = "extract" | "clean";
type StoneActionSelection = { action: StoneAction; request: ExtractStoneRequest | CleanStonesRequest };
const getActionEvent = (action: StoneAction) => action === "extract" ? "stone_extracted" : "broken_stones_cleaned";

interface ExtractionAttempt {
    id: number;
    character: CharacterSession;
    stone: PiedrasInItem;
    result: "pending" | "success" | "failure";
}

export const useStoneExtraction = (characterId: string, onExtracted: (response: ExtractStoneResponse | CleanStonesResponse) => void) => {
    const { character, gameConfig, runCharacterMutation, applyStoneExtractionResponse, applyStoneCleaningResponse } = useCharacterSession();
    const { showNotificationModal, showLoadingModal, closeLoadingModal, showErrorModal } = useModal();
    const [selection, setSelection] = useState<StoneActionSelection | null>(null);
    const [isPending, setPending] = useState(false);
    const [attempt, setAttempt] = useState<ExtractionAttempt | null>(null);
    const busy = useRef(false), mounted = useRef(true);
    const confirmed = useRef<ExtractStoneResponse | null>(null), unavailable = useRef(false), sequence = useRef(0);
    const settled = useRef(onExtracted);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; settled.current = onExtracted; }, [character, gameConfig, onExtracted]);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const isCleaning = selection?.action === "clean";
    const requiredItem = selection ? gameConfig?.orfebre.actions.find(action => action.event === getActionEvent(selection.action))?.item : undefined;

    const finish = useCallback(() => {
        const response = confirmed.current;
        if (!response) return;
        confirmed.current = null; busy.current = false;
        if (mounted.current) {
            setAttempt(null); setPending(false); settled.current(response);
        }
    }, []);
    const onUnavailable = useCallback(() => { unavailable.current = true; finish(); }, [finish]);

    const confirm = async () => {
        if (!selection || busy.current) return;
        busy.current = true;
        setSelection(null);
        setPending(true);
        unavailable.current = false; confirmed.current = null;
        let loading = false;
        let animating = false;
        try {
            await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (!mounted.current || current?.id !== characterId) return;
                const required = config?.orfebre.actions.find(action => action.event === getActionEvent(selection.action))?.item;
                if (!required || !findInventoryItem(current.inventario, required.idItem)) {
                    showNotificationModal({ title: "No tenés los recursos suficientes para realizar la acción." });
                    return;
                }
                const equipment = current.inventario.find(item => item.id === selection.request.equipmentItemId);
                const stone = equipment?.type === "equip" ? equipment.piedras.find(entry => entry.id === selection.request.stoneId) : undefined;
                const validStone = stone && (selection.action === "extract" ? stone.idItem !== 0 : stone.idItem === 0);
                if (!validStone) {
                    showNotificationModal({ title: "La piedra ya no está disponible para realizar la acción." });
                    return;
                }
                if (selection.action === "extract") {
                    if (!stone) return;
                    sequence.current += 1;
                    setAttempt({ id: sequence.current, character: structuredClone(current), stone: structuredClone(stone), result: "pending" });
                    const response = await extractStoneRequest(characterId, selection.request);
                    applyStoneExtractionResponse(characterId, response);
                    if (mounted.current) {
                        confirmed.current = response;
                        animating = true;
                        if (unavailable.current) finish();
                        else setAttempt(value => value ? { ...value, result: response.event.type === "stone_extracted" ? "success" : "failure" } : value);
                    }
                } else {
                    showLoadingModal("Limpiando piedra rota…"); loading = true;
                    const response = await cleanStonesRequest(characterId, selection.request);
                    applyStoneCleaningResponse(characterId, response);
                    if (mounted.current) settled.current(response);
                }
            });
        } catch (error) {
            if (loading) { closeLoadingModal(); loading = false; }
            if (mounted.current) { setAttempt(null); showErrorModal(error); }
        } finally {
            if (loading) closeLoadingModal();
            if (!animating) {
                busy.current = false;
                if (mounted.current) setPending(false);
            }
        }
    };

    return { selection, requiredItem, isCleaning, isPending, attempt, finish, onUnavailable, confirm, cancel: () => setSelection(null), select: (action: StoneAction, request: ExtractStoneRequest | CleanStonesRequest) => {
        if (busy.current) return;
        if (!request.stoneId || !gameConfig?.orfebre.actions.some(config => config.event === getActionEvent(action))) { showNotificationModal({ title: "No está disponible la configuración para realizar esta acción." }); return; }
        setSelection({ action, request });
    } };
};
