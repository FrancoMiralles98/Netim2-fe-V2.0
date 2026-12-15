import { useEffect, useRef } from "react";
import { getEnergyThreadEndpoints, paintEnergyThreads, type EnergyPoint } from "../energy-threads-renderer";
import { createSlotRerollVisuals, paintSlotReroll } from "./stone-slots-reroll-renderer";
import { getSlotRerollPhase } from "./stone-slots-reroll-timeline";
import "../orfebre-energy-threads.css";

export interface StoneSlotsRerollAnimationProps {
    origin: EnergyPoint;
    previousSlots: number;
    maxSlots: number;
    resultSlots: number | null;
    onComplete: () => void;
    onUnavailable: () => void;
}

export const StoneSlotsRerollAnimation = ({ origin, previousSlots, maxSlots, resultSlots, onComplete, onUnavailable }: StoneSlotsRerollAnimationProps) => {
    const ref = useRef<HTMLCanvasElement>(null);
    const clock = useRef(0), receivedAt = useRef<number | null>(null), done = useRef(false);
    const result = useRef(resultSlots), callbacks = useRef({ onComplete, onUnavailable });
    const refresh = useRef(() => {});
    useEffect(() => {
        callbacks.current = { onComplete, onUnavailable }; result.current = resultSlots;
        if (resultSlots !== null && receivedAt.current === null) receivedAt.current = clock.current;
        refresh.current();
    }, [resultSlots, onComplete, onUnavailable]);
    const originX = origin.x, originY = origin.y;
    useEffect(() => {
        const canvas = ref.current, ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) { callbacks.current.onUnavailable(); return; }
        const image = new Image(); image.src = "/game/Slot_Piedra.png";
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const visuals = createSlotRerollVisuals();
        let width = 0, height = 0, frame = 0, last = 0, visible = false;
        const paint = (dt: number) => {
            if (!width || !height || done.current) return;
            try {
                if (motion.matches) {
                    paintEnergyThreads(ctx,width,height,maxSlots,0,{x:originX,y:originY},Array(maxSlots).fill("empty"));
                    if (image.complete && image.naturalWidth) getEnergyThreadEndpoints(maxSlots).forEach(end => {
                        ctx.drawImage(image,end.x/1003*width-17,end.y/410*height-17,34,34);
                    });
                }
                const completed = motion.matches
                    ? getSlotRerollPhase(clock.current,maxSlots,result.current,receivedAt.current).type === "done"
                    : paintSlotReroll(ctx,width,height,{x:originX,y:originY},previousSlots,maxSlots,result.current,receivedAt.current,clock.current,dt,visuals,image);
                if (completed) { done.current = true; callbacks.current.onComplete(); }
            } catch { done.current = true; callbacks.current.onUnavailable(); }
        };
        const tick = (stamp: number) => {
            frame = 0;
            const dt = last ? Math.max(0,(stamp-last)/1000) : 0;
            last = stamp; clock.current += dt; paint(Math.min(.04,dt));
            if (!done.current) frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); frame = 0; last = 0; paint(0);
            if (visible && width > 0 && height > 0 && !document.hidden && !done.current) frame = requestAnimationFrame(tick);
        };
        refresh.current = update;
        const resize = new ResizeObserver(() => {
            const rect = canvas.getBoundingClientRect(); width = rect.width; height = rect.height;
            const dpr = Math.min(window.devicePixelRatio || 1,2);
            canvas.width = Math.max(1,Math.round(width*dpr)); canvas.height = Math.max(1,Math.round(height*dpr));
            ctx.setTransform(dpr,0,0,dpr,0,0); update();
        });
        const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
        resize.observe(canvas); intersection.observe(canvas); image.onload = update;
        motion.addEventListener("change",update); document.addEventListener("visibilitychange",update);
        return () => {
            refresh.current = () => {}; image.onload = null; cancelAnimationFrame(frame); resize.disconnect(); intersection.disconnect();
            motion.removeEventListener("change",update); document.removeEventListener("visibilitychange",update);
        };
    }, [originX,originY,previousSlots,maxSlots]);
    return <canvas ref={ref} className="orfebre-energy-threads" aria-hidden="true" />;
};
