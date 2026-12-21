import { useEffect, useState } from "react";

export const findTutorialTarget = (targets: readonly string[]): { element: HTMLElement; target: string } | null => {
    const topDialog = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].at(-1);
    const blockingModal = document.querySelector('[aria-modal="true"]:not(dialog)');
    if (blockingModal && !topDialog) return null;
    for (const target of targets) {
        const shopId = /^shop-item-(\d+)$/.exec(target)?.[1];
        const selector = `[data-tutorial-target~="${target}"]${shopId ? `, [data-tutorial-reveal-item~="${shopId}"]` : ""}`;
        const element = [...document.querySelectorAll<HTMLElement>(selector)].find(element => {
            if (topDialog && !topDialog.contains(element)) return false;
            if (element.closest('[hidden], [inert], dialog:not([open])') || element.matches(":disabled")) return false;
            return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
        });
        if (element) return { element, target };
    }
    return null;
};

/** Resalta el control real, incluso dentro de los diálogos nativos, sin interceptar clics. */
export const useTutorialHighlight = (targets: readonly string[], enabled: boolean) => {
    const [activeTarget, setActiveTarget] = useState<string | null>(null);
    useEffect(() => {
        if (!enabled) return;
        let highlighted: HTMLElement | undefined;
        let frame = 0;
        const update = () => {
            const result = findTutorialTarget(targets);
            const next = result?.element;
            const targetName = result?.target ?? null;
            if (highlighted !== next) {
                highlighted?.removeAttribute("data-tutorial-highlight");
                highlighted = next;
                highlighted?.setAttribute("data-tutorial-highlight", "true");
            }
            setActiveTarget(current => current === targetName ? current : targetName);
        };
        const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true,
            attributeFilter: ["open", "hidden", "disabled", "class", "style", "data-tutorial-target", "data-tutorial-reveal-item", "aria-modal"] });
        window.addEventListener("resize", schedule);
        update();
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", schedule);
            cancelAnimationFrame(frame);
            highlighted?.removeAttribute("data-tutorial-highlight");
        };
    }, [targets, enabled]);
    return enabled ? activeTarget : null;
};
