import { useEffect, useRef, type ReactNode } from "react";
import { getNetimAuraColor, type NetimAuraColor } from "./netim-aura-colors";
import { createNetimAuraRenderer } from "./netim-aura-renderer";
import "./netim-aura.css";

type NetimAuraProps = {
    id: number;
    children: ReactNode;
    enabled?: boolean;
    colorsById?: Readonly<Partial<Record<number, NetimAuraColor>>>;
};

export function NetimAura({ id, children, enabled = true, colorsById }: NetimAuraProps) {
    const hostRef = useRef<HTMLSpanElement>(null);
    const backRef = useRef<HTMLCanvasElement>(null);
    const frontRef = useRef<HTMLCanvasElement>(null);
    const color = getNetimAuraColor(id, colorsById);

    useEffect(() => {
        const host = hostRef.current, back = backRef.current, front = frontRef.current;
        if (!enabled || !host || !back || !front) return;
        const renderer = createNetimAuraRenderer(back, front, color);
        if (!renderer) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let visible = false, frame = 0, disposed = false;
        const draw = (time: number) => {
            frame = 0;
            if (disposed || !visible || document.hidden) return;
            renderer.draw(motion.matches ? 2.7 : time / 1000);
            if (!motion.matches) frame = requestAnimationFrame(draw);
        };
        const resume = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            if (!disposed && visible && !document.hidden) frame = requestAnimationFrame(draw);
        };
        const resize = new ResizeObserver(() => { renderer.resize(); resume(); });
        resize.observe(host);
        const intersection = new IntersectionObserver(entries => {
            visible = entries.some(entry => entry.isIntersecting);
            resume();
        });
        intersection.observe(host);
        document.addEventListener("visibilitychange", resume);
        motion.addEventListener("change", resume);
        renderer.resize();
        return () => {
            disposed = true;
            cancelAnimationFrame(frame);
            resize.disconnect(); intersection.disconnect();
            document.removeEventListener("visibilitychange", resume);
            motion.removeEventListener("change", resume);
        };
    }, [color, enabled]);

    return (
        <span ref={hostRef} className="netim-aura" aria-hidden="true">
            {enabled && <canvas ref={backRef} className="netim-aura__smoke netim-aura__smoke--back" />}
            <span className="netim-aura__content">{children}</span>
            {enabled && <canvas ref={frontRef} className="netim-aura__smoke netim-aura__smoke--front" />}
        </span>
    );
}
