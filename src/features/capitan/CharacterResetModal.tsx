import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { CharacterSession, IdItemList } from "netim2-shared";
import { getItemImagePath } from "../inventory/getItemImagePath";

export const CharacterResetModal = ({ character, title, materialId, canConfirm = true, children, onCancel, onConfirm }: {
    character: CharacterSession; title: string; materialId: number; canConfirm?: boolean; children: ReactNode; onCancel: () => void; onConfirm: () => void;
}) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const materials = character.inventario.filter(item => item.idItem === materialId && item.type === "utility");
    const quantity = materials.reduce((total, item) => total + (item.type === "utility" ? item.cantidad : 0), 0);
    useEffect(() => {
        const element = dialog.current, previous = document.activeElement;
        element?.showModal();
        return () => { element?.close(); if (previous instanceof HTMLElement) previous.focus(); };
    }, []);

    return createPortal(
        <dialog ref={dialog} onCancel={event => { event.preventDefault(); onCancel(); }} aria-labelledby={titleId} className="fixed inset-0 m-auto w-[380px] max-w-[calc(100%-32px)] rounded border border-[#a98952] bg-[#11100e] p-6 text-center font-sans text-sm text-[#eee0c5] shadow-2xl backdrop:bg-black/60">
            <h2 id={titleId} className="font-serif text-lg text-[#efd09a]">{title}</h2>
            {children}
            <p className="mt-4 text-xs">Esta acción requiere 1 unidad del siguiente ítem:</p>
            <div className="mt-3 flex items-center justify-center gap-3">
                <div className="size-10 shrink-0 bg-[url('/game/Slot_Piedra.png')] bg-cover p-1">
                    <img src={getItemImagePath(materialId as IdItemList) ?? undefined} alt="Material de restablecimiento" className="h-full w-full object-contain" />
                </div>
                <span>{materials[0]?.name ?? "Material de restablecimiento"}</span>
            </div>
            <p className={`mt-2 text-xs ${quantity > 0 ? "text-emerald-200" : "text-red-400"}`}>{quantity} disponibles</p>
            <div className="mt-6 flex justify-center gap-4">
                <button autoFocus type="button" onClick={onCancel} className="cursor-pointer rounded border border-[#8d7043] bg-[#231c13] px-4 py-2 hover:bg-[#382a19]">Cancelar</button>
                <button type="button" onClick={onConfirm} disabled={quantity < 1 || !canConfirm} className="cursor-pointer rounded border border-[#b78c48] bg-[#4b3018] px-4 py-2 hover:bg-[#67421f] disabled:cursor-not-allowed disabled:opacity-50">Restablecer</button>
            </div>
        </dialog>, document.body,
    );
};
