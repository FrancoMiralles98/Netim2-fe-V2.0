import { useEffect, useRef, type CSSProperties } from "react";
import type { ItemWeightRarity } from "netim2-shared";
import { paintCommonItemAura } from "./common-item-aura-renderer";
import "./encantador-item-aura.css";

export interface EncantadorItemAuraProps {
    rarity?: ItemWeightRarity;
    paused?: boolean;
    className?: string;
    style?: CSSProperties;
}

/** Transparent gray aura for common equipment; other rarities have no effect yet. */
export const EncantadorItemAura = ({ rarity, paused = false, className = "", style }: EncantadorItemAuraProps) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const time = useRef(0);

    useEffect(() => {
        if (rarity !== "Comun") return;
        const canvas = ref.current, ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let width = 0, height = 0, visible = false, frame = 0, last = 0;
        const paint = () => {
            if (width > 0 && height > 0) paintCommonItemAura(ctx, width, height, time.current);
        };
        const tick = (stamp: number) => {
            frame = 0;
            if (last) time.current += Math.min((stamp - last) / 1000, .05);
            last = stamp;
            paint();
            frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame);
            frame = 0; last = 0;
            paint();
            if (visible && width > 0 && height > 0 && !paused && !motion.matches && !document.hidden) {
                frame = requestAnimationFrame(tick);
            }
        };
        const resize = new ResizeObserver(() => {
            const rect = canvas.getBoundingClientRect();
            width = rect.width; height = rect.height;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.round(width * dpr));
            canvas.height = Math.max(1, Math.round(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            update();
        });
        const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
        resize.observe(canvas); intersection.observe(canvas);
        motion.addEventListener("change", update);
        document.addEventListener("visibilitychange", update);
        return () => {
            cancelAnimationFrame(frame);
            resize.disconnect(); intersection.disconnect();
            motion.removeEventListener("change", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [rarity, paused]);

    if (rarity !== "Comun") return null;
    return <canvas ref={ref} className={`encantador-item-aura ${className}`} style={style} aria-hidden="true" />;
};
