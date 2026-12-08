import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { ItemWeightRarity } from "netim2-shared";
import { RARITY_AURAS } from "./rarity-aura.config";
import { createRarityAuraPainter } from "./rarity-aura-renderer";
import "./encantador-rarity-aura.css";

export interface EncantadorRarityAuraProps {
    rarity?: ItemWeightRarity;
    children: ReactNode;
    paused?: boolean;
    /** Fixed reference item height in CSS pixels, independent of the actual item. */
    referenceHeight?: number;
    className?: string;
    style?: CSSProperties;
}

type AuraStyle = CSSProperties & {
    "--encantador-aura-height": string;
    "--encantador-aura-color": string;
    "--encantador-aura-inner-radius": string;
    "--encantador-aura-outer-radius": string;
    "--encantador-aura-inner-opacity": string;
    "--encantador-aura-outer-opacity": string;
};

/** Six-rarity aura around existing item visuals, without changing their interactions. */
export const EncantadorRarityAura = ({ rarity, children, paused = false, referenceHeight = 112, className = "", style }: EncantadorRarityAuraProps) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const time = useRef(0);
    const config = rarity ? RARITY_AURAS[rarity] : undefined;

    useEffect(() => {
        if (!config) return;
        const surface = canvas.current, ctx = surface?.getContext("2d");
        if (!surface || !ctx) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const paintAura = createRarityAuraPainter(config);
        let width = 0, height = 0, visible = false, frame = 0;
        let last: number | null = null, lastPaint = 0;
        const paint = () => {
            if (width > 0 && height > 0) paintAura(ctx, width, height, time.current);
        };
        const tick = (stamp: number) => {
            frame = 0;
            if (last !== null) time.current += Math.min((stamp - last) / 1000, .05);
            last = stamp;
            if (stamp - lastPaint >= 1000 / 30) { paint(); lastPaint = stamp; }
            frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = null; lastPaint = 0;
            paint();
            if (visible && width > 0 && height > 0 && !paused && !motion.matches && !document.hidden) {
                frame = requestAnimationFrame(tick);
            }
        };
        const resize = new ResizeObserver(() => {
            const rect = surface.getBoundingClientRect(); width = rect.width; height = rect.height;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            surface.width = Math.max(1, Math.round(width * dpr));
            surface.height = Math.max(1, Math.round(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            update();
        });
        const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
        resize.observe(surface); intersection.observe(surface);
        motion.addEventListener("change", update);
        document.addEventListener("visibilitychange", update);
        return () => {
            cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect();
            motion.removeEventListener("change", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [config, paused]);

    if (!config) return <>{children}</>;
    const auraStyle: AuraStyle = {
        "--encantador-aura-height": `${(Number.isFinite(referenceHeight) && referenceHeight > 0 ? referenceHeight : 112) * 3.12}px`,
        "--encantador-aura-color": config.color,
        "--encantador-aura-inner-radius": `${(1 + config.level * .4) * 1.3}px`,
        "--encantador-aura-outer-radius": `${(3 + config.level * 1.8) * 1.3}px`,
        "--encantador-aura-inner-opacity": `${Math.min(1, (.45 + config.level * .07) * 1.5) * 100}%`,
        "--encantador-aura-outer-opacity": `${Math.min(1, (.18 + config.level * .06) * 1.8) * 100}%`,
        ...style,
    };
    return (
        <div className={`encantador-rarity-aura ${className}`} style={auraStyle}>
            <canvas ref={canvas} className="encantador-rarity-aura__canvas" aria-hidden="true" />
            <div className="encantador-rarity-aura__content">{children}</div>
        </div>
    );
};
