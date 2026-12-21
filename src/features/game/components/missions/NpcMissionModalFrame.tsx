import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { MissionJournalProps } from "./MissionJournalView";
import { missionAccentClasses } from "./mission-theme";
import "./npc-mission-modal.css";

interface NpcMissionModalFrameProps extends MissionJournalProps {
    titleId: string;
    viewKey?: number | null;
    children: ReactNode;
    isPending: boolean;
    onClose: () => void;
}

export const NpcMissionModalFrame = ({ character, titleId, viewKey, children, isPending, onClose }: NpcMissionModalFrameProps) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
        };
    }, []);

    useEffect(() => { if (!isPending) closeRef.current?.focus(); }, [viewKey, isPending]);

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Escape" && !isPending) {
            event.preventDefault();
            event.stopPropagation();
            onClose();
        }
        if (event.key !== "Tab") return;
        const elements = modalRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"], a[href]');
        if (!elements?.length) { event.preventDefault(); return; }
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };

    return createPortal(
        <div className="fixed inset-0 z-[9000] grid place-items-center bg-black/40 p-4">
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-busy={isPending}
                onKeyDown={handleKeyDown}
                className={`npc-mission-modal custom-scrollbar relative max-h-[calc(100dvh-32px)] w-[620px] max-w-full overflow-y-auto bg-[#0c0c0c] text-[#f3e7cd] shadow-[0_16px_60px_#000c] ${missionAccentClasses[character.reino ?? "jinno"]}`}
            >
                <button ref={closeRef} type="button" disabled={isPending} onClick={onClose} className="absolute top-5 right-5 z-10 cursor-pointer rounded border border-[#a18147] bg-[#17130e] px-2 py-1 text-xs text-[#f5d28a] hover:border-amber-200 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-50">Cerrar ×</button>
                {children}
            </div>
        </div>,
        document.body,
    );
};
