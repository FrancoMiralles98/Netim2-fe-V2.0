import { useEffect, useRef, type CSSProperties } from "react";
import "./encantador-bonus-lock.css";

const LockGlyph = ({ className }: { className?: string }) => <svg className={className} viewBox="0 0 16 18" fill="none" aria-hidden="true">
    <path d="M4 7V5a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.7" />
    <rect x="1.5" y="7" width="13" height="9.5" rx="2" fill="currentColor" />
    <path d="M8 10.5v3" stroke="#4a3216" strokeWidth="1.7" strokeLinecap="round" />
</svg>;

/** Existing locks stay quiet; confirmed state changes trigger a burst or fragmentation. */
export const EncantadorBonusLock = ({ blocked }: { blocked: boolean }) => {
    const root = useRef<HTMLSpanElement>(null);
    const previouslyBlocked = useRef(blocked);
    useEffect(() => {
        const changed = blocked !== previouslyBlocked.current;
        previouslyBlocked.current = blocked;
        const node = root.current;
        if (!node || !changed) return;
        node.dataset.effect = blocked ? "lock" : "unlock";
        const timer = window.setTimeout(() => { delete node.dataset.effect; }, 1100);
        return () => { window.clearTimeout(timer); delete node.dataset.effect; };
    }, [blocked]);

    return <span ref={root} className="encantador-bonus-lock" data-blocked={blocked} role="img" aria-label={blocked ? "Bonus bloqueado" : "Bonus desbloqueado"} title={blocked ? "Bonus bloqueado" : undefined}>
        <LockGlyph className="encantador-bonus-lock__icon" />
        {Array.from({ length: 6 }, (_, index) => <span key={index} aria-hidden="true" className="encantador-bonus-lock__fragment" style={{
            "--fragment-clip": ["polygon(0 0, 55% 0, 45% 38%, 0 30%)", "polygon(55% 0, 100% 0, 100% 35%, 45% 38%)", "polygon(0 30%, 45% 38%, 60% 63%, 0 70%)", "polygon(45% 38%, 100% 35%, 100% 68%, 60% 63%)", "polygon(0 70%, 60% 63%, 45% 100%, 0 100%)", "polygon(60% 63%, 100% 68%, 100% 100%, 45% 100%)"][index],
            "--fragment-x": `${(index % 2 === 0 ? -1 : 1) * (18 + index * 4)}px`,
            "--fragment-y": `${-25 + Math.floor(index / 2) * 28}px`,
            "--fragment-turn": `${(index % 2 === 0 ? -1 : 1) * (60 + index * 23)}deg`,
        } as CSSProperties}><LockGlyph /></span>)}
        <span className="encantador-bonus-lock__flash" aria-hidden="true" />
        {Array.from({ length: 24 }, (_, index) => {
            const angle = index * Math.PI * 2 / 24;
            const distance = 22 + (index % 4) * 9;
            return <span key={index} aria-hidden="true" className={`encantador-bonus-lock__spark ${index % 3 === 0 ? "encantador-bonus-lock__spark--star" : ""}`} style={{
                "--lock-x": `${Math.cos(angle) * distance}px`,
                "--lock-y": `${Math.sin(angle) * distance}px`,
                "--lock-turn": `${index * 37}deg`,
                "--lock-delay": `${(index % 4) * 25}ms`,
            } as CSSProperties} />;
        })}
    </span>;
};
