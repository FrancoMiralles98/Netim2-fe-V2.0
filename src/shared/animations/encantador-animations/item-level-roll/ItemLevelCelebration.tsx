import { useEffect, useRef, type CSSProperties } from "react";
import { getItemLevelCelebration } from "./item-level-celebration";

export const ItemLevelCelebration = ({ value, active, revealId }: { value: number; active: boolean; revealId: number }) => {
    const root = useRef<HTMLSpanElement>(null);
    const previousId = useRef(revealId), wasRolling = useRef(active);
    const effect = getItemLevelCelebration(value);
    useEffect(() => {
        const node = root.current;
        if (!node) return;
        node.removeAttribute("data-burst");
        if (active) { wasRolling.current = true; return; }
        const completed = wasRolling.current && revealId > 0 && revealId !== previousId.current;
        wasRolling.current = false; previousId.current = revealId;
        if (completed) node.dataset.burst = "true";
    }, [active, revealId, value]);

    return (
        <span ref={root} aria-hidden="true" className="encantador-item-level-celebration">
            {Array.from({ length: effect.sparks + effect.glints }, (_, index) => {
                const glint = index >= effect.sparks;
                const angle = index * 2.39996;
                const radius = effect.distance * (.55 + (index % 5) * .11);
                return <span
                    key={index}
                    className={`encantador-item-level-celebration__particle ${glint ? "encantador-item-level-celebration__particle--glint" : ""}`}
                    style={{
                        "--spark-x": `${Math.cos(angle) * radius}px`,
                        "--spark-y": `${Math.sin(angle) * radius * .65 - 12}px`,
                        "--spark-turn": `${index * 47}deg`,
                        "--spark-delay": `${(index % 6) * 22}ms`,
                        "--spark-size": `${glint ? 12 + (index % 4) * 2 : 4 + (index % 2) * 2}px`,
                    } as CSSProperties}
                />;
            })}
        </span>
    );
};
