import { useEffect, useRef, type CSSProperties } from "react";
import { getEnergyThreadEndpoints, paintEnergyThreads, type EnergyPoint, type EnergyThreadState } from "./energy-threads-renderer";
import { getEnergyThreadReveal } from "./energy-thread-reveal";
import "./orfebre-energy-threads.css";

export interface OrfebreEnergyThreadsProps {
    slots: number;
    paused?: boolean;
    className?: string;
    style?: CSSProperties;
    /** Item anchor in reference coordinates (1003 × 410). */
    origin?: EnergyPoint;
    states?: readonly EnergyThreadState[];
    animateEntrance?: boolean;
    onSlotReached?: (index: number) => void;
    hiddenSlots?: readonly number[];
}

/** Only energy threads, no background, equipment or endpoint circles. */
export function OrfebreEnergyThreads({
    slots, paused = false, className = "", style, origin, states, animateEntrance = false, onSlotReached, hiddenSlots,
}: OrfebreEnergyThreadsProps) {
    const ref = useRef<HTMLCanvasElement>(null);
    const animationTime = useRef(0);
    const reportedSlots = useRef(new Set<number>());
    const originX = origin?.x ?? 374, originY = origin?.y ?? 246;
    const statesKey = states?.join(",") ?? "";
    const hiddenKey = hiddenSlots?.join(",") ?? "";
    useEffect(() => {
        const canvas = ref.current, ctx = canvas?.getContext("2d");
        const reportReached = (elapsed: number) => {
            getEnergyThreadEndpoints(slots).forEach((_, index) => {
                if (!reportedSlots.current.has(index) && getEnergyThreadReveal(index, elapsed).reached) {
                    reportedSlots.current.add(index);
                    onSlotReached?.(index);
                }
            });
        };
        if (!canvas || !ctx) { reportReached(Infinity); return; }
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let width = 0, height = 0, visible = false, frame = 0, last = 0;
        const threadStates = statesKey ? statesKey.split(",") as EnergyThreadState[] : [];
        const paint = () => {
            if (width <= 0 || height <= 0) return;
            const revealElapsed = animateEntrance && !motion.matches ? animationTime.current : Infinity;
            paintEnergyThreads(ctx, width, height, slots, animationTime.current, { x: originX, y: originY }, threadStates, revealElapsed, hiddenKey ? hiddenKey.split(",").map(Number) : []);
            reportReached(revealElapsed);
        };
        const tick = (stamp: number) => {
            frame = 0;
            if (last) animationTime.current += Math.min((stamp - last) / 1000, .05);
            last = stamp;
            paint();
            frame = requestAnimationFrame(tick);
        };
        const update = () => {
            if (frame) cancelAnimationFrame(frame);
            frame = 0; last = 0;
            paint();
            if (visible && width > 0 && height > 0 && slots > 0 && !paused && !motion.matches && !document.hidden) {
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
    }, [slots, paused, originX, originY, statesKey, hiddenKey, animateEntrance, onSlotReached]);
    return <canvas ref={ref} className={`orfebre-energy-threads ${className}`} style={style} aria-hidden="true" />;
}
