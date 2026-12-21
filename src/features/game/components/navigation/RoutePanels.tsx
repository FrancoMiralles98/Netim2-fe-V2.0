import type { MissionOwner, NpcShopId, ReinosNames } from "netim2-shared";
import { ButtonReino } from "../../../../shared/button/ButtonReino";
import { SHOP_MISSION_OWNERS, tiendas } from "../../../tiendas/tiendas.config";
import { useCharacterSession } from "../../../characterSession/hooks/useCharacterSession";
import { NpcMissionBadges } from "./NpcMissionBadges";

interface RoutePanelsProps {
    reino: ReinosNames | null;
    isExploreActive: boolean;
    onExplore: () => void;
    activeStore: NpcShopId | null;
    onStore: (tipo: NpcShopId) => void;
    isBlacksmithActive: boolean;
    onBlacksmith: () => void;
    isGoldsmithActive: boolean;
    onGoldsmith: () => void;
    isEnchanterActive: boolean;
    onEnchanter: () => void;
    isCaptainActive: boolean;
    onCaptain: () => void;
}

export const RoutePanels = ({ reino, isExploreActive, onExplore, activeStore, onStore, isBlacksmithActive, onBlacksmith, isGoldsmithActive, onGoldsmith, isEnchanterActive, onEnchanter, isCaptainActive, onCaptain }: RoutePanelsProps) => {
    const { gameConfig } = useCharacterSession();
    const missionNotice = (owner: MissionOwner) => ({
        cornerContent: <NpcMissionBadges missions={gameConfig?.missions ?? []} owner={owner} />,
        tutorialMission: gameConfig?.missions?.some(mission => mission.owner === owner && mission.category === "tutorial") ?? false,
    });
    return (
    <section id='paneles de rutas'>
        {reino && (
            <>
                <div className="relative mt-[2rem]" id='fondo-chico'>
                    <img
                        className="block w-full h-[165px]"
                        src={`/game/fondo-2-${reino}.png`}
                        alt=""
                    />
                    <div className="absolute inset-0 z-10 flex flex-col items-start justify-start gap-1 px-4 pt-4">
                        <ButtonReino reino={reino} texto="Clasificación" />
                        <ButtonReino reino={reino} texto="Gremio" />
                        <ButtonReino reino={reino} texto="Item Shop" />
                        <ButtonReino reino={reino} texto="Wiki" />
                    </div>
                </div>
                <div className="relative mt-[2rem]" id='fondo-grande'>
                    <img
                        className="block h-[30rem] w-full"
                        src={`/game/fondo-${reino}.png`}
                        alt=""
                    />
                    <div className="absolute mt-[5rem] mb-[1rem] inset-0 z-10 flex flex-col items-start justify-start gap-[5px] px-4">
                        <ButtonReino reino={reino} texto="Explorar" onClick={onExplore} pressed={isExploreActive} tutorialTarget="explore" />
                        {(["general", "weapons", "armors"] as const).map(tipo => (
                            <ButtonReino key={tipo} reino={reino} texto={tiendas[tipo].nombre} tutorialTarget={tipo === "general" ? "shop-general" : undefined} onClick={() => onStore(tipo)} pressed={activeStore === tipo} {...missionNotice(SHOP_MISSION_OWNERS[tipo])} />
                        ))}
                        <ButtonReino reino={reino} texto="Arena" {...missionNotice("arena")} />
                        <ButtonReino reino={reino} texto="Herrero" tutorialTarget="blacksmith" onClick={onBlacksmith} pressed={isBlacksmithActive} {...missionNotice("herrero")} />
                        <ButtonReino reino={reino} texto="Capitán" onClick={onCaptain} pressed={isCaptainActive} {...missionNotice("capitan")} />
                        <ButtonReino reino={reino} texto="Establo" onClick={() => onStore("stable")} pressed={activeStore === "stable"} />
                        <ButtonReino reino={reino} texto="Encantador" tutorialTarget="enchanter" onClick={onEnchanter} pressed={isEnchanterActive} {...missionNotice("encantador")} />
                        <ButtonReino reino={reino} texto="Orfebre" tutorialTarget="goldsmith" onClick={onGoldsmith} pressed={isGoldsmithActive} {...missionNotice("orfebre")} />
                        <ButtonReino reino={reino} texto="Mercado" {...missionNotice("mercado")} />
                        <ButtonReino reino={reino} texto="La Costa" onClick={() => onStore("fishing")} pressed={activeStore === "fishing"} {...missionNotice("pescador")} />
                    </div>
                </div>
            </>
        )}
    </section>
    );
};
