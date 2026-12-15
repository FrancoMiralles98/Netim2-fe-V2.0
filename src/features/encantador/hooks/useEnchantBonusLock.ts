import { useEffect, useRef, useState } from "react";
import type { BonusInItem } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { lockEnchantBonusRequest, unlockEnchantBonusRequest } from "../api/enchant.services";
import { countLockedBonuses } from "../utils/count-locked-bonuses";

export type EnchantLockMode = "lock" | "unlock";

export const useEnchantBonusLock = (characterId: string) => {
    const { character, gameConfig, runCharacterMutation, applyEnchantResponse } = useCharacterSession();
    const { showErrorModal, showNotificationModal } = useModal();
    const [isPending, setPending] = useState(false);
    const busy = useRef(false), mounted = useRef(true);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; }, [character, gameConfig]);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

    const setBonusLock = async (itemId: string, bonusRef: BonusInItem["bonusRef"], mode: EnchantLockMode) => {
        if (busy.current) return;
        busy.current = true; setPending(true);
        try {
            const response = await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (!mounted.current || current?.id !== characterId) return;
                const item = current.inventario.find(entry => entry.id === itemId);
                if (item?.type !== "equip") throw new Error("Equipo no disponible");
                const bonus = item.explicitBonus.find(entry => entry.bonusRef === bonusRef);
                if (!bonus) throw new Error("Seleccioná un bonus explícito del equipo.");
                if ((bonus.blocked === true) === (mode === "lock")) {
                    throw new Error(mode === "lock" ? "El bonus ya está bloqueado." : "El bonus no está bloqueado.");
                }
                if (mode === "lock") {
                    const maxLocks = config?.encantador.max_locked_explicit_bonuses;
                    if (maxLocks === undefined || !Number.isSafeInteger(maxLocks) || maxLocks < 0) {
                        throw new Error("El límite de bloqueos no está disponible.");
                    }
                    if (countLockedBonuses(item.explicitBonus) >= maxLocks) {
                        showNotificationModal({ title: "Se alcanzó el límite de bloqueos." });
                        return;
                    }
                }
                const material = config?.encantador.actions[mode === "lock" ? "lockBonus" : "unlockBonus"];
                if (!material) throw new Error("La configuración de bloqueo de bonus no está disponible.");
                if (!current.inventario.some(entry => entry.type === "utility" && entry.idItem === material.idItem && entry.cantidad >= 1)) {
                    showNotificationModal({ title: `Necesitás 1 ${material.name} para ${mode === "lock" ? "bloquear" : "desbloquear"} el bonus.` });
                    return;
                }
                const request = mode === "lock" ? lockEnchantBonusRequest : unlockEnchantBonusRequest;
                const result = await request(characterId, { itemId, bonusRef });
                applyEnchantResponse(characterId, result);
                return result;
            });
            if (mounted.current) return response;
        } catch (error) {
            if (mounted.current) showErrorModal(error);
        } finally {
            busy.current = false;
            if (mounted.current) setPending(false);
        }
    };

    return { setBonusLock, isPending };
};
