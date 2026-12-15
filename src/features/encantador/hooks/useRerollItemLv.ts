import { useEffect, useRef, useState } from "react";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { findInventoryItem } from "../../../shared/utils/find-inventory-item";
import { rerollItemLvRequest } from "../api/enchant.services";
import { ITEM_LEVEL_ROLL_DURATION_MS } from "../../../shared/animations/encantador-animations/item-level-roll/item-level-roll-timing";

export const useRerollItemLv = (characterId: string) => {
    const { character, gameConfig, runCharacterMutation, applyEnchantResponse } = useCharacterSession();
    const { showErrorModal, showNotificationModal } = useModal();
    const [isPending, setPending] = useState(false);
    const [revealId, setRevealId] = useState(0);
    const sequence = useRef(0);
    const busy = useRef(false), mounted = useRef(true);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; }, [character, gameConfig]);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

    const rerollItemLv = async (itemId: string) => {
        if (busy.current) return;
        busy.current = true; setPending(true); setRevealId(0);
        try {
            const response = await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (!mounted.current || current?.id !== characterId) return;
                const item = current.inventario.find(entry => entry.id === itemId);
                if (item?.type !== "equip") throw new Error("Equipo no disponible");
                const material = config?.encantador.actions.rerollItemLv;
                if (!material) throw new Error("La configuración para cambiar el ItemLv no está disponible.");
                const owned = findInventoryItem(current.inventario, material.idItem);
                if (owned?.type !== "utility" || !Number.isSafeInteger(owned.cantidad)) {
                    showNotificationModal({ title: `Necesitás 1 ${material.name} para cambiar el ItemLv.` });
                    return;
                }
                const startedAt = performance.now();
                const result = await rerollItemLvRequest(characterId, { itemId, materialItemId: owned.id });
                applyEnchantResponse(characterId, result);
                const remaining = ITEM_LEVEL_ROLL_DURATION_MS - (performance.now() - startedAt);
                if (remaining > 0) await new Promise<void>(resolve => setTimeout(resolve, remaining));
                return result;
            });
            if (mounted.current && response) {
                setRevealId(++sequence.current);
                return response;
            }
        } catch (error) {
            if (mounted.current) showErrorModal(error);
        } finally {
            busy.current = false;
            if (mounted.current) setPending(false);
        }
    };

    return { rerollItemLv, isPending, revealId };
};
