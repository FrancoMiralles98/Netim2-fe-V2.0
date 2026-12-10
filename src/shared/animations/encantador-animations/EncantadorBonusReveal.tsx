import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { BonusTierLv } from "netim2-shared";
import { BONUS_REVEAL_AFTERGLOW, BONUS_REVEAL_DURATION, createBonusRevealPainter } from "./bonus-reveal-renderer";
import "./encantador-bonus-reveal.css";

export interface EncantadorBonusRevealProps {
    children: ReactNode;
    /** Undefined uses a white effect for bonus groups without tiers. */
    tier?: BonusTierLv;
    paused?: boolean;
    className?: string;
    style?: CSSProperties;
    onComplete?: () => void;
}

/** Mount with a new key for each confirmed result. Reveals all row content together. */
export const EncantadorBonusReveal = ({ children, tier, paused = false, className = "", style, onComplete }: EncantadorBonusRevealProps) => {
    const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
    const completion = useRef(onComplete), pause = useRef(paused);
    const updatePlayback = useRef<(() => void) | null>(null);
    useEffect(() => { completion.current = onComplete; }, [onComplete]);
    useEffect(() => { pause.current = paused; updatePlayback.current?.(); }, [paused]);

    useEffect(() => {
        const node = root.current, surface = canvas.current, ctx = surface?.getContext("2d");
        if (!node || !surface) return;
        let frame = 0, last: number | null = null, elapsed = 0, finished = false;
        let width = 0, height = 0;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const paint = createBonusRevealPainter(tier);
        const finish = () => {
            if (finished) return;
            finished = true; cancelAnimationFrame(frame); frame = 0;
            node.style.setProperty("--bonus-reveal-progress", "100%");
            node.dataset.complete = "true";
            ctx?.clearRect(0, 0, width, height);
            completion.current?.();
        };
        const draw = () => {
            node.style.setProperty("--bonus-reveal-progress", `${Math.min(1, elapsed / BONUS_REVEAL_DURATION) * 100}%`);
            if (ctx && width > 0 && height > 0) paint(ctx, width, height, elapsed);
        };
        const tick = (stamp: number) => {
            frame = 0;
            if (last !== null) elapsed += Math.min(stamp - last, 50);
            last = stamp;
            draw();
            if (elapsed >= BONUS_REVEAL_DURATION + BONUS_REVEAL_AFTERGLOW) finish();
            else frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = null;
            if (finished) return;
            if (motion.matches || !ctx) { finish(); return; }
            draw();
            if (!pause.current && !document.hidden) frame = requestAnimationFrame(tick);
        };
        const resize = new ResizeObserver(() => {
            const rect = surface.getBoundingClientRect(); width = rect.width; height = rect.height;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            surface.width = Math.max(1, Math.round(width * dpr));
            surface.height = Math.max(1, Math.round(height * dpr));
            ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (finished) ctx?.clearRect(0, 0, width, height);
            else draw();
        });
        node.dataset.complete = "false";
        resize.observe(surface);
        updatePlayback.current = update;
        motion.addEventListener("change", update);
        document.addEventListener("visibilitychange", update);
        update();
        return () => {
            cancelAnimationFrame(frame); resize.disconnect(); updatePlayback.current = null;
            motion.removeEventListener("change", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [tier]);

    return (
        <div ref={root} className={`encantador-bonus-reveal ${className}`} style={style}>
            <div className="encantador-bonus-reveal__content">{children}</div>
            <canvas ref={canvas} className="encantador-bonus-reveal__canvas" aria-hidden="true" />
        </div>
    );
};
