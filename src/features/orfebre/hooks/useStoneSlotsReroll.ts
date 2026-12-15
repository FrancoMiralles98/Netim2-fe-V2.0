import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterSession, RerollStoneSlotsResponse } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { findInventoryItem } from "../../../shared/utils/find-inventory-item";
import { rerollStoneSlotsRequest } from "../api/orfebre.services";
import { getSlotRerollWaitStart, SLOT_REROLL } from "../../../shared/animations/orfebre-animations/stone-slots-reroll/stone-slots-reroll-timeline";

interface SlotsRerollAttempt {
    id: number;
    character: CharacterSession;
    previousSlots: number;
    maxSlots: number;
    resultSlots: number | null;
}

export const useStoneSlotsReroll = (characterId: string, onCompleted: (response: RerollStoneSlotsResponse) => void) => {
    const { character, gameConfig, runCharacterMutation, applyStoneSlotsResponse } = useCharacterSession();
    const { showNotificationModal, showErrorModal } = useModal();
    const [selection, setSelection] = useState<string | null>(null);
    const [isPending, setPending] = useState(false);
    const [attempt, setAttempt] = useState<SlotsRerollAttempt | null>(null);
    const busy = useRef(false), mounted = useRef(true);
    const confirmed = useRef<RerollStoneSlotsResponse | null>(null), unavailable = useRef(false), sequence = useRef(0);
    const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null), earliestFinish = useRef(0);
    const latest = useRef({ character, gameConfig, onCompleted });
    useEffect(() => { latest.current = { character, gameConfig, onCompleted }; }, [character, gameConfig, onCompleted]);
    useEffect(() => { mounted.current = true; return () => {
        mounted.current = false;
        if (fallbackTimer.current !== null) clearTimeout(fallbackTimer.current);
    }; }, []);
    const requiredItem = gameConfig?.orfebre.actions.find(action => action.event === "stone_slots_rerolled")?.item;

    const finish = useCallback(() => {
        const response = confirmed.current;
        if (!response) return;
        confirmed.current = null; busy.current = false;
        if (mounted.current) { setAttempt(null); setPending(false); latest.current.onCompleted(response); }
    }, []);
    const onUnavailable = useCallback(() => {
        unavailable.current = true;
        if (!confirmed.current || fallbackTimer.current !== null) return;
        const remaining = earliestFinish.current-performance.now();
        if (remaining <= 0) finish();
        else fallbackTimer.current = setTimeout(() => { fallbackTimer.current = null; finish(); },remaining);
    }, [finish]);

    const confirm = async () => {
        if (!selection || busy.current) return;
        busy.current = true; setSelection(null); setPending(true);
        unavailable.current = false; confirmed.current = null;
        let animating = false;
        try {
            await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (!mounted.current || current?.id !== characterId) return;
                const equipment = current.inventario.find(item => item.id === selection);
                if (equipment?.type !== "equip") throw new Error("El equipo ya no está disponible.");
                if (equipment.piedras.length > 0) {
                    showNotificationModal({ title: "Retirá todas las piedras, incluidas las rotas, antes de cambiar las ranuras." }); return;
                }
                if (!Number.isSafeInteger(equipment.maxSlots) || equipment.maxSlots <= 0) {
                    showNotificationModal({ title: "Este equipo no admite ranuras para piedras." }); return;
                }
                const required = config?.orfebre.actions.find(action => action.event === "stone_slots_rerolled")?.item;
                if (!required) throw new Error("La configuración para cambiar ranuras no está disponible.");
                const material = findInventoryItem(current.inventario, required.idItem);
                if (material?.type !== "utility" || !Number.isSafeInteger(material.cantidad) || material.cantidad < 1) {
                    showNotificationModal({ title: "No tenés los recursos suficientes para realizar la acción." }); return;
                }
                earliestFinish.current = performance.now()+(getSlotRerollWaitStart(equipment.maxSlots)+SLOT_REROLL.minWait)*1000;
                setAttempt({ id: ++sequence.current, character: structuredClone(current), previousSlots: equipment.slot, maxSlots: equipment.maxSlots, resultSlots: null });
                const response = await rerollStoneSlotsRequest(characterId, { equipmentItemId: equipment.id, materialItemId: material.id });
                applyStoneSlotsResponse(characterId, response);
                if (mounted.current) {
                    confirmed.current = response; animating = true;
                    setAttempt(currentAttempt => currentAttempt ? { ...currentAttempt, resultSlots: response.item.slot } : currentAttempt);
                    if (unavailable.current) onUnavailable();
                }
            });
        } catch (error) {
            if (mounted.current) { setAttempt(null); showErrorModal(error); }
        } finally {
            if (!animating) {
                busy.current = false;
                if (mounted.current) setPending(false);
            }
        }
    };

    return { selection, requiredItem, isPending, attempt, finish, onUnavailable, confirm, cancel: () => setSelection(null), select: (itemId: string) => {
        if (busy.current) return;
        if (!requiredItem) { showNotificationModal({ title: "La configuración para cambiar ranuras no está disponible." }); return; }
        setSelection(itemId);
    } };
};
