import { useEffect, useRef, useState } from "react";
import type { InventoryItem, NpcShopId, SellShopItemRequest } from "netim2-shared";
import { useCharacterSession } from "../../characterSession/hooks/useCharacterSession";
import { useModal } from "../../../shared/modal/hooks/useModal";
import { sellShopItemRequest } from "../api/shop.services";
import { isValidShopSale } from "../quick-sale-selection";

export const useShopSale = (shopId: NpcShopId) => {
    const { character, applyShopSaleResponse, runCharacterMutation } = useCharacterSession();
    const { showLoadingModal, closeLoadingModal, showErrorModal, showNotificationModal } = useModal();
    const [isPending, setIsPending] = useState(false);
    const pending = useRef(false);
    const mounted = useRef(true);
    const latestCharacter = useRef(character);
    useEffect(() => { latestCharacter.current = character; }, [character]);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

    const sellMany = async (entries: SellShopItemRequest) => {
        if (!character || pending.current || !isValidShopSale(character.inventario, entries)) return;
        const selection = entries.map(entry => ({ ...entry }));
        const characterId = character.id;
        pending.current = true;
        setIsPending(true);
        showLoadingModal(selection.length > 1 ? "Vendiendo ítems…" : "Vendiendo ítem…");
        try {
            return await runCharacterMutation(characterId, async () => {
                const current = latestCharacter.current;
                if (!mounted.current || !current || current.id !== characterId) return;
                if (!isValidShopSale(current.inventario, selection)) {
                    showNotificationModal({ title: "El inventario cambió. Revisá los ítems y las cantidades seleccionadas para vender." });
                    return;
                }
                const response = await sellShopItemRequest(shopId, characterId, selection);
                applyShopSaleResponse(characterId, response);
                return response;
            });
        } catch (error) {
            if (mounted.current) showErrorModal(error);
        } finally {
            pending.current = false;
            if (mounted.current) setIsPending(false);
            closeLoadingModal();
        }
    };

    const sell = async (item: InventoryItem, quantity: number): Promise<void> => { await sellMany([{ itemId: item.id, quantity }]); };
    return { sell, sellMany, isPending };
};
