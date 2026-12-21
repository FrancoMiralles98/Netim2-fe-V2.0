import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { TutorialTipDefinition } from "./tutorial.types";
import { getAboveSpotlightLayout, getLeftSpotlightLayout, getSpotlightLayout, type TargetBounds } from "./spotlight-layout";

interface SpotlightFrame extends TargetBounds { viewportWidth: number; viewportHeight: number; anchors: (TargetBounds & { target: string })[] }

const SpotlightWindow = ({ tip, onClose, onVisibilityChange }: { tip: TutorialTipDefinition; onClose: () => void; onVisibilityChange?: (visible: boolean) => void }) => {
    const [frame, setFrame] = useState<SpotlightFrame | null>(null);
    const [cardHeight, setCardHeight] = useState(360);
    const [detailIndex, setDetailIndex] = useState(0);
    const cardRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        let animationFrame = 0;
        let scrolled = false;
        const measure = () => {
            const target = document.querySelector<HTMLElement>(`[data-tutorial-target="${tip.target}"]`);
            const blocked = document.querySelector('dialog[open], [aria-modal="true"]:not([data-tutorial-spotlight])');
            if (!target || blocked || target.closest("[hidden], [inert]") || !target.getClientRects().length) {
                setFrame(current => current === null ? current : null);
                return;
            }
            let rect = target.getBoundingClientRect();
            if (!scrolled) {
                const available = tip.details.filter(detail => !detail.optional || (detail.target && document.querySelector(`[data-tutorial-target="${detail.target}"]`)));
                const current = tip.stepByStep ? available[Math.min(detailIndex, available.length - 1)] : undefined;
                const focusTarget = (current?.target ? document.querySelector<HTMLElement>(`[data-tutorial-target="${current.target}"]`) : null) ?? target;
                const focusRect = focusTarget.getBoundingClientRect();
                if (focusTarget !== target || focusRect.top < 8 || focusRect.bottom > window.innerHeight - 8 || focusRect.left < 8 || focusRect.right > window.innerWidth - 8) {
                    focusTarget.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
                    rect = target.getBoundingClientRect();
                }
                scrolled = true;
            }
            const anchors = tip.details.flatMap(detail => {
                if (!detail.target) return [];
                const element = target.querySelector<HTMLElement>(`[data-tutorial-target="${detail.target}"]`)
                    ?? document.querySelector<HTMLElement>(`[data-tutorial-target="${detail.target}"]`);
                if (!element || !element.getClientRects().length || element.closest("[hidden], [inert]")) return [];
                const bounds = element.getBoundingClientRect();
                return [{ target: detail.target, left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height }];
            });
            const next = { left: rect.left, top: rect.top, width: rect.width, height: rect.height,
                viewportWidth: window.innerWidth, viewportHeight: window.innerHeight, anchors };
            setFrame(current => current && JSON.stringify(current) === JSON.stringify(next) ? current : next);
        };
        const schedule = () => { cancelAnimationFrame(animationFrame); animationFrame = requestAnimationFrame(measure); };
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open", "style", "class", "aria-modal"] });
        const resizeObserver = new ResizeObserver(schedule);
        const target = document.querySelector(`[data-tutorial-target="${tip.target}"]`);
        if (target) resizeObserver.observe(target);
        window.addEventListener("resize", schedule);
        window.addEventListener("scroll", schedule, true);
        schedule();
        return () => {
            observer.disconnect(); resizeObserver.disconnect(); cancelAnimationFrame(animationFrame);
            window.removeEventListener("resize", schedule);
            window.removeEventListener("scroll", schedule, true);
        };
    }, [tip.target, tip.details, tip.stepByStep, detailIndex]);

    const visible = Boolean(frame);
    const details = tip.details.filter(detail => !detail.optional || frame?.anchors.some(anchor => anchor.target === detail.target));
    const sequential = tip.stepByStep && details.length > 0;
    const activeIndex = Math.min(detailIndex, Math.max(0, details.length - 1));
    const activeDetail = sequential ? details[activeIndex] : undefined;
    const activeAnchor = activeDetail ? frame?.anchors.find(anchor => anchor.target === activeDetail.target) : undefined;
    const above = frame && activeAnchor && activeDetail?.placement === "above" ? getAboveSpotlightLayout(activeAnchor, frame.viewportWidth) : null;
    const stacked = activeDetail?.placement === "above" ? above : (frame && tip.placement === "left" ? getLeftSpotlightLayout(frame, frame.viewportWidth, frame.viewportHeight, tip.details.filter(detail => detail.placement !== "above").length) : null);
    const stackedVisible = Boolean(stacked);
    useEffect(() => {
        onVisibilityChange?.(visible);
        return () => onVisibilityChange?.(false);
    }, [visible, onVisibilityChange]);

    useEffect(() => {
        if (!visible) return;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        buttonRef.current?.focus({ preventScroll: true });
        const observer = new ResizeObserver(() => {
            const height = cardRef.current?.getBoundingClientRect().height;
            if (height) setCardHeight(current => current === height ? current : height);
        });
        if (cardRef.current) observer.observe(cardRef.current);
        return () => {
            observer.disconnect(); document.body.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
        };
    }, [visible, stackedVisible, detailIndex]);

    if (!frame) return null;
    const shownDetails = activeDetail ? [activeDetail] : details;
    const { hole, left, top, width, maxHeight, line } = getSpotlightLayout(activeAnchor ?? frame, frame.viewportWidth, frame.viewportHeight, cardHeight);
    const controls = <div className="flex items-center justify-between gap-2">
        {sequential && <span className="text-xs text-[#d1c09c]">{activeIndex + 1} / {details.length}</span>}
        <div className="ml-auto flex gap-2">
            {sequential && activeIndex > 0 && <button type="button" onClick={() => setDetailIndex(activeIndex - 1)} className="tutorial-guide-action">Anterior</button>}
            <button ref={buttonRef} type="button" onClick={() => {
                if (sequential && activeIndex < details.length - 1) setDetailIndex(activeIndex + 1);
                else onClose();
            }} className="tutorial-guide-action">{sequential && activeIndex < details.length - 1 ? "Siguiente" : "Entendido"}</button>
        </div>
    </div>;
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
        if (event.key === "Tab") {
            const elements = cardRef.current?.querySelectorAll<HTMLElement>('button, [tabindex="0"]');
            if (!elements?.length) return;
            const first = elements[0];
            const last = elements[elements.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    };
    return createPortal(
        <div data-tutorial-spotlight role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onKeyDown={handleKeyDown} className="tutorial-spotlight">
            <svg aria-hidden="true" className="tutorial-spotlight-shade" width="100%" height="100%">
                <path fill="rgba(0,0,0,.65)" fillRule="evenodd" d={`M0 0H${frame.viewportWidth}V${frame.viewportHeight}H0Z M${hole.left} ${hole.top}H${hole.right}V${hole.bottom}H${hole.left}Z`} />
                <rect className="tutorial-spotlight-outline" x={hole.left} y={hole.top} width={hole.right - hole.left} height={hole.bottom - hole.top} rx="3" />
                {stacked ? shownDetails.map((detail, index) => {
                    const anchor = frame.anchors.find(anchor => anchor.target === detail.target);
                    if (!anchor) return null;
                    const startX = stacked.left + (above ? stacked.width / 2 : stacked.width);
                    const startY = above ? stacked.top + stacked.height : stacked.top + (sequential ? detailIndex : index) * (stacked.rowHeight + stacked.rowGap) + stacked.rowHeight / 2;
                    const endX = above ? anchor.left + anchor.width / 2 : anchor.left - 6;
                    const endY = above ? anchor.top - 6 : anchor.top + anchor.height / 2;
                    const middle = (startX + endX) / 2;
                    return <g key={detail.label}>
                        <path className="tutorial-spotlight-line" d={above
                            ? `M${startX} ${startY}V${(startY + endY) / 2}H${endX}V${endY}`
                            : `M${startX} ${startY}H${middle}V${endY}H${endX}`} />
                        <circle cx={endX} cy={endY} r="3" fill="#f5d28a" />
                    </g>;
                }) : <>
                    <path className="tutorial-spotlight-line" d={`M${line.startX} ${line.startY}V${(line.startY + line.endY) / 2}H${line.endX}V${line.endY}`} />
                    <circle cx={line.startX} cy={line.startY} r="3" fill="#f5d28a" />
                </>}
            </svg>
            {stacked ? <div ref={cardRef} className="tutorial-spotlight-stack" style={{ left: stacked.left, top: stacked.top + (sequential && !above ? detailIndex * (stacked.rowHeight + stacked.rowGap) : 0), width: stacked.width, gap: stacked.rowGap }}>
                <h3 id={titleId} className="sr-only">{tip.title}</h3>
                <p id={descriptionId} className="sr-only">{tip.description}</p>
                {shownDetails.map(detail => <section key={detail.label} tabIndex={0} aria-label={detail.label} aria-live="polite" className="tutorial-spotlight-callout custom-scrollbar" style={{ height: stacked.rowHeight }}>
                    <h4 className="font-metin text-[15px] text-[#f5d28a]">{detail.label}</h4>
                    <p className="mt-1 text-[13px] leading-snug text-[#e4d6bb]">{detail.value}</p>
                </section>)}
                <footer className="text-right" style={{ height: 44 }}>
                    {controls}
                </footer>
            </div> : <div ref={cardRef} className="tutorial-spotlight-card" style={{ left, top, width, maxHeight }}>
                <div tabIndex={0} aria-label="Contenido del consejo" className="custom-scrollbar min-h-0 overflow-y-auto p-5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-200">
                    <p className="text-[10px] tracking-[.15em] text-[#c9a355] uppercase">Consejo del Capitán</p>
                    <h3 id={titleId} className="mt-1 font-metin text-lg text-[#f5d28a]">{activeDetail?.label ?? tip.title}</h3>
                    <p id={descriptionId} className="mt-3 text-[13px] leading-relaxed text-[#e4d6bb]">{activeDetail?.value ?? tip.description}</p>
                    {!sequential && <dl className="mt-3 text-[13px]">
                        {shownDetails.map(detail => <div key={detail.label} className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-[#a18147]/30 py-2">
                            <dt className="text-[#d1c09c]">{detail.label}</dt><dd className="text-[#9ee6c8]">{detail.value}</dd>
                        </div>)}
                    </dl>}
                    {!sequential && tip.footer && <p className="mt-3 text-xs leading-relaxed text-[#d1c09c]">{tip.footer}</p>}
                </div>
                <footer className="shrink-0 border-t border-[#a18147]/40 px-5 py-3 text-right">
                    {controls}
                </footer>
            </div>}
        </div>, document.body,
    );
};

export const TutorialSpotlight = ({ tip, storageKey, onVisibilityChange }: { tip: TutorialTipDefinition; storageKey: string; onVisibilityChange?: (visible: boolean) => void }) => {
    const [open, setOpen] = useState(() => {
        try { return sessionStorage.getItem(storageKey) !== "seen"; } catch { return true; }
    });
    const dismiss = () => {
        try { sessionStorage.setItem(storageKey, "seen"); } catch { /* La ayuda sigue funcionando sin almacenamiento. */ }
        setOpen(false);
    };
    return <>
        <button type="button" onClick={() => setOpen(true)} className="mt-3 w-full cursor-pointer text-xs text-[#f5d28a] underline focus-visible:outline-2 focus-visible:outline-amber-200">Ver consejo: {tip.title}</button>
        {open && <SpotlightWindow tip={tip} onClose={dismiss} onVisibilityChange={onVisibilityChange} />}
    </>;
};
