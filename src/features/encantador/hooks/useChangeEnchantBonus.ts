import { getEnchantChange, type EnchantChangeGroup } from "../utils/enchant-change";
import { useEffect, useRef, useState } from "react";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import type { EnchantActionFeedback } from "../types/enchant-action-feedback";
import { changeEnchantBonusRequest, changeRandomImplicitRequest } from "../api/enchant.services";
import { useModal } from "../../../shared/modal/hooks/useModal";
import type { EnchantItemResponse } from "netim2-shared";
import { getEnchantBonusReveal, type EnchantBonusReveal } from "../utils/enchant-bonus-reveal";

const MIN_CHANNELING_MS = 500;

export const useChangeEnchantBonus = (characterId: string) => {
    const { character, gameConfig, runCharacterMutation, applyEnchantResponse } = useCharacterSession();
    const { showErrorModal, showNotificationModal } = useModal();
    const [isPending, setIsPending] = useState(false);
    const [feedback, setFeedback] = useState<EnchantActionFeedback | null>(null);
    const [reveal, setReveal] = useState<EnchantBonusReveal | null>(null);
    const sequence = useRef(0);
    const busy = useRef(false);
    const mounted = useRef(true);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; }, [character, gameConfig]);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const changeBonus = async (itemId: string, group: EnchantChangeGroup) => {
        if (busy.current) return;
        busy.current = true;
        setIsPending(true);
        setFeedback(null);
        let resultReveal: EnchantBonusReveal | null = null;
        try {
            const response = await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (!mounted.current || current?.id !== characterId) return;
                const item = current.inventario.find(entry => entry.id === itemId);
                if (item?.type !== "equip" || !config) throw new Error("Equipo no disponible");
                const addition = getEnchantChange(item, group, config.encantador.actions);
                if (!addition) {
                    setFeedback({ itemId, group, status: "failed", message: "Este equipo no tiene bonus de este tipo para cambiar o no admite esta acción." });
                    showNotificationModal({ title: "Este equipo no tiene bonus de este tipo para cambiar o no admite esta acción." });
                    return;
                }
                if (!current.inventario.some(entry => entry.type === "utility" && entry.idItem === addition.material.idItem && entry.cantidad >= 1)) {
                    setFeedback({ itemId, group, status: "failed", message: `Necesitas 1 ${addition.material.name} para cambiar los bonus.` });
                    showNotificationModal({ title: `Necesitás 1 ${addition.material.name} para cambiar los bonus.` });
                    return;
                }
                const startedAt = performance.now();
                let result: EnchantItemResponse;
                try {
                    result = addition.operation === "change_random_implicit"
                        ? await changeRandomImplicitRequest(characterId, { itemId })
                        : await changeEnchantBonusRequest(characterId, addition.operation, { itemId });
                } finally {
                    const remaining = MIN_CHANNELING_MS - (performance.now() - startedAt);
                    if (remaining > 0) await new Promise<void>(resolve => setTimeout(resolve, remaining));
                }
                applyEnchantResponse(characterId, result);
                resultReveal = getEnchantBonusReveal(item, result, ++sequence.current);
                return result;
            });
            if (mounted.current && response) {
                setReveal(resultReveal);
                setFeedback({ itemId, group, status: response.outcome, message: response.outcome === "success"
                    ? "Los bonus del equipo se cambiaron."
                    : "El intento falló. Se consumió el material y los bonus actuales se conservaron." });
                return response;
            }
        } catch (error) {
            if (mounted.current) {
                showErrorModal(error);
                setFeedback({ itemId, group, status: "failed", message: error instanceof Error ? error.message : "No se pudo completar la acción. Intenta nuevamente." });
            }
        } finally {
            busy.current = false;
            if (mounted.current) {
                setIsPending(false);
            }
        }
    };

    const finishReveal = (id: number) => setReveal(current => current?.id === id ? null : current);
    return { changeBonus, isPending: isPending || reveal !== null, feedback, reveal, finishReveal };
};
