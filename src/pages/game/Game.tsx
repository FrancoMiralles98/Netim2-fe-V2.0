import { useState } from "react";
import type { NpcShopId } from "netim2-shared";
import { CharacterPanel } from "../../features/game/components/profile/CharacterPanel";
import { Navbar } from "../../features/game/components/hud/Navbar";
import { RoutePanels } from "../../features/game/components/navigation/RoutePanels";
import { CharacterSectionNav, type CharacterSection } from "../../features/game/components/navigation/CharacterSectionNav";
import { CharacterSkillsPanel } from "../../features/game/components/skills/CharacterSkillsPanel";
import { MissionJournal } from "../../features/game/components/missions/MissionJournal";
import { Historial } from "../../features/game/components/historial/Historial";
import { Explorar } from "../../features/explorar/Explorar";
import { Tienda } from "../../features/tiendas/Tienda";
import { Herrero } from "../../features/herrero/Herrero";
import { Orfebre } from "../../features/orfebre/Orfebre";
import { Encantador } from "../../features/encantador/Encantador";
import { Capitan } from "../../features/capitan/Capitan";
import { esNpcShopId } from "../../features/tiendas/tiendas.config";
import { useGameGuard } from "../../features/game/hooks/useGame";
import { useStartFight } from "../../features/fight/hooks/useStartFight";
import { FightView } from "../../features/fight/FightView";
import { useHistoryDetail } from "../../features/game/hooks/useHistoryDetail";
import { HistoryFightResult } from "../../features/game/components/historial/HistoryFightResult";
import { BeginningModal } from "../../features/game/components/onboarding/BeginningModal";
import { TutorialGuide } from "../../features/tutorial/TutorialGuide";

export const Game = () => {
    const [isForgePending, setIsForgePending] = useState(false);
    const [isEnchantPending, setIsEnchantPending] = useState(false);
    const [isGoldsmithPending, setIsGoldsmithPending] = useState(false);
    const [activeSection, setActiveSection] = useState<CharacterSection | "explorar" | "herrero" | "orfebre" | "encantador" | "capitan" | NpcShopId>("perfil");
    const {
        character,
        worldSessionId,
        gameReady,
    } = useGameGuard();
    const { response: fight, startFight, isPending: isStartingFight, clearFight } = useStartFight(character?.id);
    const { response: historyDetail, openDetail, closeDetail } = useHistoryDetail(character?.id);
    if (!gameReady || !character || !worldSessionId) {
        return null;
    }

    const reino = character.reino;
    const isExploring = activeSection === "explorar";
    const activeStore = esNpcShopId(activeSection) ? activeSection : null;

    return (
        <>
        {character.beginning && <BeginningModal key={character.id} character={character} />}
        <TutorialGuide character={character} activeSection={activeSection} isInFight={Boolean(fight)} isForgePending={isForgePending} isEnchantPending={isEnchantPending} isGoldsmithPending={isGoldsmithPending} isHistoryOpen={Boolean(historyDetail)} onNavigate={setActiveSection} />
        <div hidden={Boolean(fight || historyDetail)}>
        <section
            id='bg'
            className={`min-h-[100dvh] bg-auto bg-top ${isExploring ? "overflow-x-clip" : "min-w-[1300px]"}`}
            style={{
                backgroundImage: "linear-gradient(to right, #000 0%, transparent calc(50% - 650px), transparent calc(50% + 650px), #000 100%), url('/game/bg-game.png')",
                backgroundRepeat: 'no-repeat, repeat',
            }}
        >
            <div id='position' className={`mx-auto grid min-h-[300px] ${isExploring
                ? "w-full max-w-[1300px] grid-cols-[minmax(0,17%)_minmax(0,1fr)]"
                : "w-[1300px] grid-cols-[17%_auto]"}`}>
                <Navbar character={character} />
                <RoutePanels
                    reino={reino}
                    isExploreActive={isExploring}
                    onExplore={() => setActiveSection("explorar")}
                    activeStore={activeStore}
                    onStore={setActiveSection}
                    isBlacksmithActive={activeSection === "herrero"}
                    onBlacksmith={() => setActiveSection("herrero")}
                    isGoldsmithActive={activeSection === "orfebre"}
                    onGoldsmith={() => setActiveSection("orfebre")}
                    isEnchanterActive={activeSection === "encantador"}
                    onEnchanter={() => setActiveSection("encantador")}
                    isCaptainActive={activeSection === "capitan"}
                    onCaptain={() => setActiveSection("capitan")}
                />
                <div className={isExploring ? "min-w-0" : undefined}>
                    <CharacterSectionNav
                        reino={reino}
                        activeSection={activeSection === "perfil" || activeSection === "habilidades" || activeSection === "misiones" || activeSection === "historial" ? activeSection : null}
                        onSelectSection={setActiveSection}
                        hasClaimableMissions={character.mission_option.missionsInProgress.some(mission => Boolean(mission.completedAt) && !character.mission_option.idMissionsDone.includes(mission.missionId))}
                    />

                    {!fight && activeSection === "perfil" && <CharacterPanel character={character} />}
                    {!fight && activeSection === "herrero" && <Herrero key={character.id} character={character} onBusyChange={setIsForgePending} />}
                    {!fight && activeSection === "orfebre" && <Orfebre key={character.id} character={character} onBusyChange={setIsGoldsmithPending} />}
                    {!fight && activeSection === "encantador" && <Encantador key={character.id} character={character} onBusyChange={setIsEnchantPending} />}
                    {!fight && activeSection === "capitan" && <Capitan key={character.id} character={character} />}
                    {!fight && activeStore && <Tienda key={`${character.id}-${activeStore}`} character={character} tipo={activeStore} />}
                    {!fight && activeSection === "habilidades" && <CharacterSkillsPanel character={character} />}
                    {!fight && activeSection === "misiones" && (
                        <MissionJournal key={character.id} character={character} />
                    )}
                    {!fight && activeSection === "historial" && (
                        <Historial key={character.id} character={character} onDetail={historialId => void openDetail(historialId)} />
                    )}
                    {(isExploring || fight) && (
                        <div hidden={Boolean(fight)}>
                            <Explorar
                                key={character.id}
                                reino={reino}
                                isStartingFight={isStartingFight}
                                onFight={(mob, quantity) => startFight({ idMob: mob.idMob, quantity })}
                            />
                        </div>
                    )}
                </div>
            </div>
        </section>
        </div>
        {fight && (
            <div className="min-h-dvh w-full bg-[#0c0d10] pb-10">
                <FightView
                    key={fight.fightPlaybackPayload.fightId}
                    response={fight}
                    onBack={() => {
                        setActiveSection("explorar");
                        clearFight();
                    }}
                />
            </div>
        )}
        {!fight && historyDetail && (
            <div className="min-h-dvh w-full bg-[#0c0d10] pb-10">
                <HistoryFightResult
                    response={historyDetail}
                    onBack={() => {
                        setActiveSection("historial");
                        closeDetail();
                    }}
                />
            </div>
        )}
        </>
    )
}
