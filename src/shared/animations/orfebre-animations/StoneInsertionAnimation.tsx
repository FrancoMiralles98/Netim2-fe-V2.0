import { useEffect, useRef } from "react";
import { getEnergyThreadEndpoints, type EnergyPoint } from "./energy-threads-renderer";
import { createStoneInsertionVisuals, paintStoneInsertion } from "./stone-insertion-renderer";
import type { StoneInsertionResult } from "./stone-insertion-timeline";
import "./orfebre-energy-threads.css";

export interface StoneInsertionAnimationProps {
    slots: number;
    slotIndex: number;
    origin: EnergyPoint;
    result: StoneInsertionResult;
    onComplete: () => void;
    onUnavailable: () => void;
}

export const StoneInsertionAnimation = ({ slots, slotIndex, origin, result, onComplete, onUnavailable }: StoneInsertionAnimationProps) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const clock = useRef(0);
    const receivedAt = useRef<number | null>(null);
    const callbacks = useRef({ onComplete, onUnavailable });
    const resultRef = useRef(result);
    const done = useRef(false);
    const refresh = useRef<() => void>(() => {});
    useEffect(() => {
        callbacks.current = { onComplete, onUnavailable };
        resultRef.current = result;
        if (result !== "pending" && receivedAt.current === null) receivedAt.current = clock.current;
        refresh.current();
    }, [result, onComplete, onUnavailable]);
    const originX = origin.x, originY = origin.y;

    useEffect(() => {
        const canvas = ref.current, ctx = canvas?.getContext("2d"), end = getEnergyThreadEndpoints(slots)[slotIndex];
        if (!canvas || !ctx || !end) { callbacks.current.onUnavailable(); return; }
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const visual = createStoneInsertionVisuals();
        let width = 0, height = 0, frame = 0, last = 0, visible = false;
        const paint = (dt: number) => {
            if (!width || !height || done.current) return;
            try {
                if (motion.matches) paintStoneInsertion(ctx, width, height, { x: originX, y: originY }, end, slotIndex, .9, 0, null, "pending", visual);
                const complete = motion.matches ? resultRef.current !== "pending"
                    : paintStoneInsertion(ctx, width, height, { x: originX, y: originY }, end, slotIndex, clock.current, dt, receivedAt.current, resultRef.current, visual);
                if (complete) { done.current = true; callbacks.current.onComplete(); }
            } catch {
                done.current = true; callbacks.current.onUnavailable();
            }
        };
        const tick = (stamp: number) => {
            frame = 0;
            const elapsed = last ? Math.max(0, (stamp - last) / 1000) : 0;
            last = stamp;
            // The movement follows elapsed time even if a frame is delayed;
            // only particle integration is capped to avoid a large physics step.
            clock.current += elapsed; paint(Math.min(.04, elapsed));
            if (!done.current) frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = 0;
            paint(0);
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
        motion.addEventListener("change", update); document.addEventListener("visibilitychange", update);
        return () => { refresh.current = () => {}; cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect(); motion.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
    }, [slots, slotIndex, originX, originY]);

    return <canvas ref={ref} className="orfebre-energy-threads" aria-hidden="true" />;
};
