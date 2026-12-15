import { useCallback, useState, type ReactNode } from "react";
import { OrfebreEnergyThreads, type OrfebreEnergyThreadsProps } from "./OrfebreEnergyThreads";
import { getEnergyThreadEndpoints } from "./energy-threads-renderer";
import "./orfebre-thread-connections.css";

interface OrfebreThreadConnectionsProps extends Omit<OrfebreEnergyThreadsProps, "animateEntrance" | "onSlotReached"> {
    animateEntrance?: boolean;
    renderSlot: (index: number) => ReactNode;
}

/** Montar con key del equipo para reproducir la entrada solo al colocarlo. */
export const OrfebreThreadConnections = ({ renderSlot, className = "", style, animateEntrance = true, ...threads }: OrfebreThreadConnectionsProps) => {
    const [arrived, setArrived] = useState<ReadonlySet<number>>(() => new Set());
    const revealSlot = useCallback((index: number) => setArrived(current => new Set([...current, index])), []);

    return (
        <div className={`orfebre-thread-connections ${className}`} style={style}>
            <OrfebreEnergyThreads {...threads} animateEntrance={animateEntrance} onSlotReached={revealSlot} />
            {getEnergyThreadEndpoints(threads.slots).map((endpoint, index) => (
                <div
                    key={index}
                    className="orfebre-thread-connections__slot"
                    data-revealed={!animateEntrance || arrived.has(index)}
                    data-animate-entrance={animateEntrance}
                    aria-hidden={animateEntrance && !arrived.has(index)}
                    inert={animateEntrance && !arrived.has(index)}
                    style={{ left: `${endpoint.x / 1003 * 100}%`, top: `${endpoint.y / 410 * 100}%` }}
                >
                    {renderSlot(index)}
                </div>
            ))}
        </div>
    );
};
