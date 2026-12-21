import { useEffect, useRef } from "react";
import type { AttributesRefKeys } from "netim2-shared";
import { paintAttributeEssences, type AttributeEssenceValues } from "./attribute-essence-renderer";

export const AttributeEssenceThreads = ({ values, highlightedStat = null }: { values: AttributeEssenceValues; highlightedStat?: AttributesRefKeys | null }) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const highlightRef = useRef(highlightedStat);
    const repaintRef = useRef<(() => void) | null>(null);
    useEffect(() => {
        highlightRef.current = highlightedStat;
        repaintRef.current?.();
    }, [highlightedStat]);
    const { VIT, STR, INT, DEX } = values;
    useEffect(() => {
        const canvas = ref.current, ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let width = 0, height = 0, visible = false, frame = 0, last = 0, time = 0;
        const paint = () => { if (width > 0 && height > 0) paintAttributeEssences(ctx, width, height, { VIT, STR, INT, DEX }, time, highlightRef.current); };
        repaintRef.current = paint;
        const tick = (stamp: number) => {
            frame = 0;
            if (last) time += Math.min((stamp - last) / 1000, .05);
            last = stamp;
            paint(); frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = 0;
            paint();
            if (visible && width > 0 && height > 0 && !motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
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
            repaintRef.current = null;
            cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect();
            motion.removeEventListener("change", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [VIT, STR, INT, DEX]);
    return <canvas ref={ref} aria-hidden="true" className="capitan-attribute-essences" />;
};
