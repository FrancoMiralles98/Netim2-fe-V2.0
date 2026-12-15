import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ItemDTO } from "netim2-shared";
import { InventoryItemVisual } from "../../inventory/components/InventoryItemVisual";

export const StoneExtractionModal = ({ item, isCleaning = false, actionLabel = isCleaning ? "Limpiar piedra" : "Extraer piedra", maxSlots, onCancel, onConfirm }: { item: ItemDTO; isCleaning?: boolean; actionLabel?: string; maxSlots?: number; onCancel: () => void; onConfirm: () => void }) => {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const element = dialog.current;
        const previous = document.activeElement;
        element?.showModal();
        return () => { element?.close(); if (previous instanceof HTMLElement) previous.focus(); };
    }, []);

    return createPortal(
        <dialog ref={dialog} onCancel={event => { event.preventDefault(); onCancel(); }} aria-labelledby="stone-extraction-title" className="fixed inset-0 m-auto w-[380px] max-w-[calc(100%-32px)] rounded border border-[#a98952] bg-[#11100e] p-6 text-center font-sans text-sm text-[#eee0c5] shadow-2xl backdrop:bg-black/60">
            <h2 id="stone-extraction-title" className="font-serif text-lg text-[#efd09a]">{actionLabel}</h2>
            {maxSlots !== undefined && <p className="mt-4 text-xs">Este equipo puede obtener un máximo de <span className="text-[#efd09a]">{maxSlots} ranuras</span>.</p>}
            <p className="mt-4 text-xs">Esta acción requiere 1 unidad del siguiente ítem:</p>
            <div className="mt-3 flex items-center justify-center gap-3">
                <div className="size-10 shrink-0 bg-[url('/game/Slot_Piedra.png')] bg-cover p-1"><InventoryItemVisual item={item} showIndicators={false} /></div>
                <span>{item.name}</span>
            </div>
            <div className="mt-6 flex justify-center gap-4">
                <button autoFocus type="button" onClick={onCancel} className="cursor-pointer rounded border border-[#8d7043] bg-[#231c13] px-4 py-2 hover:bg-[#382a19]">Cancelar</button>
                <button type="button" onClick={onConfirm} className="cursor-pointer rounded border border-[#b78c48] bg-[#4b3018] px-4 py-2 hover:bg-[#67421f]">{actionLabel}</button>
            </div>
        </dialog>, document.body,
    );
};
