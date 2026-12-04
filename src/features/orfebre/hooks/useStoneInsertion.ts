import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterSession, InsertStoneResponse } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { insertStoneRequest } from "../api/orfebre.services";

interface InsertionAttempt {
    id: number;
    equipmentId: string;
    stoneId: string;
    slotIndex: number;
    character: CharacterSession;
    result: "pending" | "success" | "failure";
}

export const useStoneInsertion = (characterId: string, onSettled: (response: InsertStoneResponse, slotIndex: number) => void) => {
    const { character, runCharacterMutation, applyStoneInsertionResponse } = useCharacterSession();
    const { showErrorModal, showNotificationModal } = useModal();
    const [attempt, setAttempt] = useState<InsertionAttempt | null>(null);
    const busy = useRef(false), mounted = useRef(true), sequence = useRef(0), unavailable = useRef(false);
    const confirmed = useRef<{ response: InsertStoneResponse; slotIndex: number } | null>(null);
    const latest = useRef(character), settled = useRef(onSettled);
    useEffect(() => { latest.current = character; settled.current = onSettled; }, [character, onSettled]);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

    const finish = useCallback(() => {
        const result = confirmed.current;
        if (!result) return;
        confirmed.current = null; busy.current = false;
        if (mounted.current) {
            setAttempt(null);
            settled.current(result.response, result.slotIndex);
        }
    }, []);
    const onUnavailable = useCallback(() => { unavailable.current = true; finish(); }, [finish]);

    const insert = async (equipmentId: string, stoneId: string, slotIndex: number) => {
        if (busy.current || !character || character.id !== characterId) return;
        busy.current = true; unavailable.current = false; confirmed.current = null;
        sequence.current += 1;
        setAttempt({ id: sequence.current, equipmentId, stoneId, slotIndex, character: structuredClone(character), result: "pending" });
        try {
            await runCharacterMutation(characterId, async () => {
                const current = latest.current;
                if (!current || current.id !== characterId || !mounted.current) { busy.current = false; if (mounted.current) setAttempt(null); return; }
                const equipment = current.inventario.find(item => item.id === equipmentId);
                const stone = current.inventario.find(item => item.id === stoneId);
                if (!equipment || equipment.type !== "equip" || !stone || stone.type !== "utility" || stone.type_utility !== "piedra" || stone.cantidad < 1 || stone.idItem === 0 || equipment.piedras.length >= equipment.slot || equipment.piedras.some(entry => entry.idItem === stone.idItem)) {
                    busy.current = false; setAttempt(null);
                    showNotificationModal({ title: "No se puede añadir esta piedra. Volvé a revisar el equipo y sus ranuras." });
                    return;
                }
                const response = await insertStoneRequest(characterId, { equipmentItemId: equipmentId, stoneItemId: stoneId });
                applyStoneInsertionResponse(characterId, response);
                if (!mounted.current) { busy.current = false; return; }
                confirmed.current = { response, slotIndex };
                if (unavailable.current) finish();
                else setAttempt(value => value ? { ...value, result: response.event.type === "stone_inserted" ? "success" : "failure" } : value);
            });
        } catch (error) {
            busy.current = false;
            if (mounted.current) { setAttempt(null); showErrorModal(error); }
        }
    };

    return { attempt, isPending: attempt !== null, insert, finish, onUnavailable };
};
