import { useEffect, useRef, useState } from "react";
import type { AttributesRefKeys } from "netim2-shared";
import { useCharacterSession } from "../characterSession/hooks/useCharacterSession";
import { useModal } from "../../shared/modal/hooks/useModal";
import { resetCharacterAttributeRequest } from "../game/api/attribute.services";
import { getAttributeRefundPoints } from "./attribute-reset";

export const useAttributeReset = (characterId: string) => {
    const { character, gameConfig, runCharacterMutation, applyAttributeResetResponse } = useCharacterSession();
    const modal = useModal();
    const [selection, setSelection] = useState<AttributesRefKeys | null>(null);
    const [isPending, setPending] = useState(false);
    const busy = useRef(false);
    const latest = useRef({ character, gameConfig });
    useEffect(() => { latest.current = { character, gameConfig }; }, [character, gameConfig]);

    const confirm = async () => {
        if (!selection || busy.current) return;
        busy.current = true;
        setPending(true);
        setSelection(null);
        modal.showLoadingModal("Restableciendo atributo...");
        try {
            await runCharacterMutation(characterId, async () => {
                const { character: current, gameConfig: config } = latest.current;
                if (current?.id !== characterId) return;
                if (getAttributeRefundPoints(current, selection) <= 0) throw new Error("El atributo no tiene puntos invertidos para restablecer.");
                const idItem = config?.capitan.reset_atributos[selection];
                if (!idItem) throw new Error("La configuración para restablecer el atributo no está disponible.");
                if (!current.inventario.some(item => item.idItem === idItem && item.type === "utility" && item.cantidad >= 1)) {
                    throw new Error("No tenés el material necesario para restablecer este atributo.");
                }
                const response = await resetCharacterAttributeRequest(characterId, { attribute: selection });
                applyAttributeResetResponse(characterId, response);
            });
        } catch (error) {
            modal.showErrorModal(error);
        } finally {
            modal.closeLoadingModal();
            busy.current = false;
            setPending(false);
        }
    };

    return { selection, isPending, confirm, cancel: () => setSelection(null), select: (attribute: AttributesRefKeys) => {
        if (busy.current) return;
        if (!latest.current.gameConfig?.capitan.reset_atributos[attribute]) {
            modal.showNotificationModal({ title: "La configuración para restablecer el atributo no está disponible." });
            return;
        }
        setSelection(attribute);
    } };
};
