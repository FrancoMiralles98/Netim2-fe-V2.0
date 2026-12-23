import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import "./netim-arrival.css";

type NetimArrivalProps = {
    baseRef: RefObject<HTMLImageElement | null>;
    ready: boolean;
    onLanded: () => void;
    children: ReactNode;
    className?: string;
};

/** One arrival per mounted Netim; scrolling back never replays the fall. */
export function NetimArrival({ baseRef, ready, onLanded, children, className = "" }: NetimArrivalProps) {
    const [phase, setPhase] = useState<"waiting" | "falling" | "landed">("waiting");
    const startedRef = useRef(false);
    const landedRef = useRef(false);

    useEffect(() => {
        const base = baseRef.current;
        if (!ready || !base || startedRef.current) return;
        // Observe the base itself, rather than the taller card or the falling image.
        const observer = new IntersectionObserver(entries => {
            if (startedRef.current || !entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .15)) return;
            startedRef.current = true;
            observer.disconnect();
            setPhase("falling");
        }, { threshold: .15 });
        observer.observe(base);
        return () => observer.disconnect();
    }, [baseRef, ready]);

    return (
        <span
            className={`netim-arrival ${className}`}
            data-phase={phase}
            onAnimationEnd={event => {
                if (event.target !== event.currentTarget || event.animationName !== "netim-arrival-fall" || landedRef.current) return;
                landedRef.current = true;
                setPhase("landed");
                onLanded();
            }}
        >
            {children}
        </span>
    );
}
