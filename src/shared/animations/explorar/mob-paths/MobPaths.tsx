import { useEffect, useId, useState, type RefObject } from "react";
import { buildMobPaths, type MobPathNode } from "./mob-path-layout";
import "./mob-paths.css";

export interface MobPathsProps {
    order?: "rows" | "sequence";
    containerRef: RefObject<HTMLElement | null>;
    nodes: readonly { id: string; available: boolean }[];
}
interface PathLayout { width: number; height: number; nodes: MobPathNode[] }

export const MobPaths = ({ containerRef, nodes, order = "rows" }: MobPathsProps) => {
    const gradientId = useId();
    const [layout, setLayout] = useState<PathLayout | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        let frame = 0;
        const anchors = [...container.querySelectorAll<HTMLElement>("[data-mob-path-anchor]")];
        const measure = () => {
            const bounds = container.getBoundingClientRect();
            if (bounds.width <= 0 || bounds.height <= 0) { setLayout(null); return; }
            const positions = nodes.flatMap(node => {
                const anchor = anchors.find(element => element.dataset.mobPathAnchor === node.id);
                if (!anchor) return [];
                const rect = anchor.getBoundingClientRect();
                if (!rect.width || !rect.height) return [];
                return [{ ...node, x: rect.left - bounds.left + rect.width / 2, y: rect.top - bounds.top + rect.height / 2 }];
            });
            const next = { width: bounds.width, height: bounds.height, nodes: positions };
            setLayout(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
        };
        const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
        const observer = new ResizeObserver(schedule);
        observer.observe(container);
        anchors.forEach(anchor => observer.observe(anchor));
        container.addEventListener("load", schedule, true);
        window.addEventListener("resize", schedule);
        schedule();
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            container.removeEventListener("load", schedule, true);
            window.removeEventListener("resize", schedule);
        };
    }, [containerRef, nodes]);

    if (!layout) return null;
    // Discovery changes update the light immediately, independently of DOM measurements.
    const availabilityById = new Map(nodes.map(node => [node.id, node.available]));
    const currentNodes = layout.nodes.map(node => ({ ...node, available: availabilityById.get(node.id) ?? false }));
    const { paths } = buildMobPaths(currentNodes, layout.width, order);
    return (
        <svg aria-hidden="true" className="explore-mob-paths" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
            <defs>
                <radialGradient id={gradientId}>
                    <stop offset="0" stopColor="#fff9ce" />
                    <stop offset=".45" stopColor="#ffe49a" />
                    <stop offset=".75" stopColor="#b78a38" />
                    <stop offset="1" stopColor="#5a391c" />
                </radialGradient>
            </defs>
            {paths.slice(1).map(path => (
                <g key={path.id} className={`explore-mob-path ${path.available ? "is-available" : "is-locked"}`}>
                    <path d={path.d} className="explore-mob-path__halo" />
                    <path d={path.d} className="explore-mob-path__line" />
                    {path.markers.map((marker, index) => (
                        <g key={index} className="explore-mob-path__marker" style={{ animationDelay: `${index * .3}s` }}>
                            <circle cx={marker.x} cy={marker.y} r="6" className="explore-mob-path__rim" />
                            <circle cx={marker.x} cy={marker.y} r="4" fill={path.available ? `url(#${gradientId})` : "#514a3d"} />
                        </g>
                    ))}
                </g>
            ))}
        </svg>
    );
};
