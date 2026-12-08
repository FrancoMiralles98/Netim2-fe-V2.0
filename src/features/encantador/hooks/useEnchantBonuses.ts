import { useEffect, useRef, useState } from "react";
import type { GetEnchantBonusesResponse, InventoryItem } from "netim2-shared";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { getEnchantBonusesRequest } from "../api/enchant.services";

export const useEnchantBonuses = (characterId: string) => {
    const [selection, setSelection] = useState<{ itemId: string; bonuses: GetEnchantBonusesResponse } | null>(null);
    const [isPending, setIsPending] = useState(false);
    const activeRequest = useRef<AbortController | null>(null);
    const { showLoadingModal, closeLoadingModal, showErrorModal } = useModal();

    useEffect(() => () => {
        if (!activeRequest.current) return;
        activeRequest.current.abort();
        activeRequest.current = null;
        closeLoadingModal();
    }, [characterId, closeLoadingModal]);

    const selectItem = async (item: Extract<InventoryItem, { type: "equip" }>) => {
        if (activeRequest.current) return;
        const controller = new AbortController();
        activeRequest.current = controller;
        setIsPending(true);
        showLoadingModal("Consultando los bonus posibles del equipo…");
        try {
            const bonuses = await getEnchantBonusesRequest({ subTypeEquip: item.sub_type_equip }, controller.signal);
            if (!controller.signal.aborted) {
                setSelection({ itemId: item.id, bonuses });
                return true;
            }
        } catch (error) {
            if (!controller.signal.aborted) showErrorModal(error);
        } finally {
            if (activeRequest.current === controller) {
                activeRequest.current = null;
                setIsPending(false);
                closeLoadingModal();
            }
        }
    };

    const clear = () => {
        if (!activeRequest.current) setSelection(null);
    };

    return { selection, isPending, selectItem, clear };
};
