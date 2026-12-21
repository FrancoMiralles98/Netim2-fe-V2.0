import { useEffect, useRef, useState } from "react";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { useModal } from "../../shared/modal/hooks/useModal";
import { resetCharacterSpecialityRequest } from "../game/api/character-skills.services";

export const useSpecialityReset = (characterId: string) => {
    const { character, gameConfig, runCharacterMutation, applySpecialityResetResponse } = useCharacterSession();
    const modal = useModal();
    const [isConfirming, setConfirming] = useState(false);
    const [isPending, setPending] = useState(false);
    const busy = useRef(false);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; }, [character, gameConfig]);

    const confirm = async () => {
        if (!isConfirming || busy.current) return;
        busy.current = true;
        setPending(true);
        setConfirming(false);
        modal.showLoadingModal("Restableciendo especialidad...");
        try {
            await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (current?.id !== characterId) return;
                if (!current.especialidad) throw new Error("El personaje no tiene una especialidad para restablecer.");
                const idItem = config?.capitan.reset_especialidad;
                if (!idItem) throw new Error("La configuración para restablecer la especialidad no está disponible.");
                if (!current.inventario.some(item => item.idItem === idItem && item.type === "utility" && item.cantidad >= 1)) {
                    throw new Error("No tenés el material necesario para restablecer la especialidad.");
                }
                const response = await resetCharacterSpecialityRequest(characterId, {});
                applySpecialityResetResponse(characterId, response);
            });
        } catch (error) {
            modal.showErrorModal(error);
        } finally {
            modal.closeLoadingModal();
            busy.current = false;
            setPending(false);
        }
    };

    return { isConfirming, isPending, confirm, cancel: () => setConfirming(false), select: () => {
        if (busy.current || !latest.current.character?.especialidad) return;
        if (!latest.current.gameConfig?.capitan.reset_especialidad) {
            modal.showNotificationModal({ title: "La configuración para restablecer la especialidad no está disponible." });
            return;
        }
        setConfirming(true);
    } };
};
