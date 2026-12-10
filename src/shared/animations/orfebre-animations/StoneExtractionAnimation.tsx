import { useEffect, useRef } from "react";
import type { EnergyPoint } from "./energy-threads-renderer";
import type { StoneInsertionResult } from "./stone-insertion-timeline";
import { createStoneExtractionVisuals, paintStoneExtraction } from "./stone-extraction-renderer";
import "./orfebre-energy-threads.css";

export interface StoneExtractionAnimationProps {
    origin: EnergyPoint;
    imageSrc: string;
    result: StoneInsertionResult;
    onComplete: () => void;
    onUnavailable: () => void;
}

export const StoneExtractionAnimation = ({ origin, imageSrc, result, onComplete, onUnavailable }: StoneExtractionAnimationProps) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const clock = useRef(0), receivedAt = useRef<number | null>(null), done = useRef(false);
    const callbacks = useRef({ onComplete, onUnavailable }), resultRef = useRef(result);
    const refresh = useRef<() => void>(() => {});
    useEffect(() => {
        callbacks.current = { onComplete, onUnavailable }; resultRef.current = result;
        if (result !== "pending" && receivedAt.current === null) receivedAt.current = clock.current;
        refresh.current();
    }, [result, onComplete, onUnavailable]);
    const originX = origin.x, originY = origin.y;
    useEffect(() => {
        const canvas = ref.current, ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) { callbacks.current.onUnavailable(); return; }
        const image = new Image(); image.src = imageSrc;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const visual = createStoneExtractionVisuals();
        let width = 0, height = 0, frame = 0, last = 0, visible = false;
        const paint = (dt: number) => {
            if (!width || !height || done.current) return;
            try {
                const complete = motion.matches ? resultRef.current !== "pending"
                    : paintStoneExtraction(ctx, width, height, { x: originX, y: originY }, clock.current, dt, receivedAt.current, resultRef.current, visual, image);
                if (complete) { done.current = true; callbacks.current.onComplete(); }
            } catch { done.current = true; callbacks.current.onUnavailable(); }
        };
        const tick = (stamp: number) => {
            frame = 0;
            const dt = last ? Math.min(.04, (stamp - last) / 1000) : 0;
            last = stamp; clock.current += dt; paint(dt);
            if (!done.current) frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = 0; paint(0);
            if (visible && width > 0 && height > 0 && !document.hidden && !motion.matches && !done.current) frame = requestAnimationFrame(tick);
        };
        refresh.current = update;
        const resize = new ResizeObserver(() => {
            const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.round(width * dpr)); canvas.height = Math.max(1, Math.round(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0); update();
        });
        const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
        resize.observe(canvas); intersection.observe(canvas);
        image.onload = update;
        motion.addEventListener("change", update); document.addEventListener("visibilitychange", update);
        return () => {
            refresh.current = () => {}; image.onload = null; cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect();
            motion.removeEventListener("change", update); document.removeEventListener("visibilitychange", update);
        };
    }, [originX, originY, imageSrc]);
    return <canvas ref={ref} className="orfebre-energy-threads" aria-hidden="true" />;
};
