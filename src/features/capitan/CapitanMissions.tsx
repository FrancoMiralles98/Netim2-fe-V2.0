import { useCallback, useId, useState } from "react";
import type { IdMissionsList } from "netim2-shared";
import type { MissionJournalProps } from "../game/components/missions/MissionJournalView";
import { MissionCard } from "../game/components/missions/MissionCard";
import { missionAccentClasses } from "../game/components/missions/mission-theme";
import { useCharacterMissions } from "../game/hooks/useCharacterMissions";
import { CapitanMissionModal } from "./CapitanMissionModal";

export const CapitanMissions = ({ character }: MissionJournalProps) => {
    const { state, retry, accept, isClaiming } = useCharacterMissions(character.id, "capitan");
    const [selectedId, setSelectedId] = useState<IdMissionsList | null>(null);
    const titleId = useId();
    const closeDetail = useCallback(() => setSelectedId(null), []);
    const missions = state.status === "ready" ? state.missions : [];
    const selected = missions.find(mission => mission.id === selectedId);

    return (
        <section aria-labelledby={titleId} aria-busy={state.status === "loading" || isClaiming} className={`flex h-full min-h-0 flex-col text-[#f3e7cd] ${missionAccentClasses[character.reino ?? "jinno"]}`}>
            <h2 id={titleId} className="mb-3 shrink-0 border-b border-[#a18147]/40 pb-2 text-center font-metin text-xl text-[#f5d28a]">Misiones disponibles</h2>
            {state.status === "loading" && <p className="text-center text-sm text-stone-300">Obteniendo misiones...</p>}
            {state.status === "error" && (
                <div role="alert" className="text-center text-sm">
                    <p>No se pudieron obtener las misiones.</p>
                    <button type="button" onClick={retry} className="mt-2 cursor-pointer text-amber-200 underline">Reintentar</button>
                </div>
            )}
            {state.status === "ready" && missions.length === 0 && <p className="text-center text-sm text-stone-300">El Capitán no tiene misiones disponibles.</p>}
            {missions.length > 0 && (
                <ul aria-label="Misiones disponibles del Capitán" className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-1 pr-2">
                    {missions.map(mission => (
                        <li key={mission.id}>
                            <MissionCard mission={mission} isSelected={mission.id === selectedId} onSelect={() => setSelectedId(mission.id)} />
                        </li>
                    ))}
                </ul>
            )}
            {selected && <CapitanMissionModal key={selected.id} character={character} mission={selected} accept={accept} isPending={isClaiming} onClose={closeDetail} />}
        </section>
    );
};
