import { useMemo, useRef, useState } from "react";
import type { GameConfigResponse, GetMobsByUbicationResponse, MobSummary } from "netim2-shared";
import { MobInfoModal } from "./MobInfoModal";
import { ZoneMobCard } from "./ZoneMobCard";
import { ZoneNetimCard } from "./ZoneNetimCard";
import { MobPaths } from "../../shared/animations/explorar/mob-paths/MobPaths";
import { getMobRouteLayout, getNetimRouteLayout } from "../../shared/animations/explorar/mob-paths/mob-path-layout";
import { MobPathBeacon } from "../../shared/animations/explorar/mob-paths/MobPathBeacon";

interface ExploreZoneProps {
    zoneId: keyof GameConfigResponse["zonas"];
    availability?: Readonly<Partial<Record<MobSummary["idMob"], boolean>>>;
    name: string;
    mobs: GetMobsByUbicationResponse;
    onBack: () => void;
    onFight: (mob: MobSummary, quantity: number) => Promise<boolean>;
    isStartingFight: boolean;
}

export const ExploreZone = ({ zoneId, name, mobs, onFight, isStartingFight, availability }: ExploreZoneProps) => {
    const [selectedMob, setSelectedMob] = useState<MobSummary | null>(null);
    const routeMobs = useMemo(() => mobs.filter(mob => mob.enemie_type !== "netim"), [mobs]);
    const netims = useMemo(() => mobs.filter(mob => mob.enemie_type === "netim"), [mobs]);
    const activeMobId = routeMobs.findLast(mob => availability?.[mob.idMob] ?? true)?.idMob;
    const pathsRef = useRef<HTMLDivElement>(null);
    const routeLayout = useMemo(() => getMobRouteLayout(routeMobs.length), [routeMobs.length]);
    const netimLayout = getNetimRouteLayout(netims.length);
    const pathNodes = useMemo(() => routeLayout.positions.map((_, index) => {
        const mob = routeMobs[index];
        return { id: mob ? String(mob.idMob) : `empty-${index}`, available: mob ? availability?.[mob.idMob] ?? true : false };
    }), [routeMobs, availability, routeLayout]);

    return (
        <section
            aria-labelledby="explore-zone-title"
            className="absolute inset-x-[6%] top-[calc(4%+40px)] bottom-[8%] flex flex-col bg-transparent text-slate-100"
        >
            <h2
                id="explore-zone-title"
                className="pointer-events-none absolute left-1/2 top-3 z-20 grid aspect-[30/7] w-[clamp(180px,32vw,320px)] max-w-[80%] -translate-x-1/2 -translate-y-1/2 place-items-center bg-[url('/explorar/map-name-plate.png')] bg-[length:90%_90%] bg-center bg-no-repeat px-7 text-center font-metin text-base leading-tight text-[#3c2918] sm:text-lg"
            >
                <span className="relative top-[3.5px]">{name}</span>
            </h2>
            <div className="relative min-h-0 flex-1 isolate">
                <img
                    src="/explorar/marco-explorar.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                />
            <div
                className="custom-scrollbar absolute inset-x-[2.8%] inset-y-[5.2%] overflow-x-hidden overflow-y-auto rounded-[18px] p-4"
                style={zoneId === "city1" ? {
                    backgroundImage: "url('/explorar/bg/explorar-city1.jpeg')",
                    backgroundSize: "100% auto",
                    backgroundRepeat: "repeat-y",
                    backgroundPosition: "center top",
                    backgroundAttachment: "local",
                } : undefined}
            >
                {routeMobs.length > 0 || netims.length > 0 ? (
                    <div ref={pathsRef} className="explore-mob-map relative isolate">
                        {routeMobs.length > 0 && <MobPaths containerRef={pathsRef} nodes={pathNodes} order="sequence" />}
                        <ul className="explore-mob-map__nodes" style={{ height: Math.max(routeLayout.height, netimLayout.height) }}>
                            {routeLayout.positions.map((position, index) => {
                                const mob = routeMobs[index];
                                return (
                                <li key={pathNodes[index].id} aria-hidden={!mob || undefined} className="explore-mob-map__node" style={{ left: `${position.x * 100}%`, top: position.y }}>
                                    {mob ? (
                                        <ZoneMobCard mob={mob} available={pathNodes[index].available} selected={mob.idMob === activeMobId} onOpen={() => setSelectedMob(mob)} />
                                    ) : (
                                        <div className="zone-mob-card pointer-events-none invisible">
                                            <div className="zone-mob-card__artwork">
                                                <img src="/explorar/mob-base.png" alt="" className="zone-mob-card__base" />
                                                <MobPathBeacon nodeId={pathNodes[index].id} available={false} />
                                            </div>
                                        </div>
                                    )}
                                </li>
                                );
                            })}
                            {netims.map((netim, index) => (
                                <li key={`netim-${netim.idMob}`} className="explore-mob-map__node" style={{ left: `${netimLayout.positions[index].x * 100}%`, top: netimLayout.positions[index].y }}>
                                    <ZoneNetimCard netim={netim} available={availability?.[netim.idMob] ?? true} onOpen={() => setSelectedMob(netim)} />
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <p className="text-sm text-slate-300">No hay mobs disponibles en esta zona.</p>
                )}
            </div>
            </div>
            {selectedMob && (
                <MobInfoModal
                    key={selectedMob.idMob}
                    mob={selectedMob}
                    onClose={() => setSelectedMob(null)}
                    isStartingFight={isStartingFight}
                    onFight={(quantity) => {
                        void onFight(selectedMob, quantity).then((started) => {
                            if (started) setSelectedMob(null);
                        });
                    }}
                />
            )}
        </section>
    );
};
