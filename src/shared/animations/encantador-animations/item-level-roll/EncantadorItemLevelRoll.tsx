import { useEffect, useRef } from "react";
import "./encantador-item-level-roll.css";
import { ItemLevelCelebration } from "./ItemLevelCelebration";
import { getItemLevelCelebration } from "./item-level-celebration";

export interface EncantadorItemLevelRollProps {
    value: number;
    active: boolean;
    /** Increment only after a successful backend response and the rolling delay. */
    revealId?: number;
    min?: number;
    max?: number;
}

export const EncantadorItemLevelRoll = ({ value, active, revealId = 0, min = 1, max = 100 }: EncantadorItemLevelRollProps) => {
    const number = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const node = number.current;
        if (!active || !node) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame = 0, previous = -Infinity, lastNumber = min;
        const low = Math.ceil(min), count = Math.max(1, Math.floor(max) - low + 1);
        const tick = (stamp: number) => {
            if (!document.hidden && stamp - previous >= 65) {
                lastNumber = low + ((lastNumber - low + 1 + Math.floor(Math.random() * Math.max(1, count - 1))) % count);
                node.textContent = String(lastNumber);
                previous = stamp;
            }
            frame = requestAnimationFrame(tick);
        };
        const update = () => {
            cancelAnimationFrame(frame); previous = -Infinity;
            if (motion.matches) node.textContent = "…";
            else frame = requestAnimationFrame(tick);
        };
        update(); motion.addEventListener("change", update);
        return () => { cancelAnimationFrame(frame); motion.removeEventListener("change", update); };
    }, [active, min, max]);

    return (
        <span className="encantador-item-level-roll" data-rolling={active} data-pulse={!active && getItemLevelCelebration(value).pulse}>
            <ItemLevelCelebration value={value} active={active} revealId={revealId} />
            <span ref={number} aria-hidden="true" className="encantador-item-level-roll__value">{active ? "…" : value}</span>
            <span role="status" className="sr-only">{active ? "Cambiando ItemLv…" : `ItemLv ${value}`}</span>
        </span>
    );
};
