import { useCallback, useId, useState } from "react";
import type { IdMissionsList, MissionOwner } from "netim2-shared";
import type { MissionJournalProps } from "./MissionJournalView";
import { MissionCard } from "./MissionCard";
import { MissionDetail } from "./MissionDetail";
import { missionAccentClasses } from "./mission-theme";
import { useCharacterMissions } from "../../hooks/useCharacterMissions";
import { NpcMissionModal } from "./NpcMissionModal";
import { NpcMissionModalFrame } from "./NpcMissionModalFrame";

interface NpcMissionsProps extends MissionJournalProps {
    owner: MissionOwner;
    npcName: string;
    onClose?: () => void;
}

/** Lista y detalle compartidos por NPCs; onClose habilita la presentación en un modal. */
export const NpcMissions = ({ character, owner, npcName, onClose }: NpcMissionsProps) => {
    const { state, retry, accept, isClaiming } = useCharacterMissions(character.id, owner);
    const [selectedId, setSelectedId] = useState<IdMissionsList | null>(null);
    const titleId = useId();
    const closeDetail = useCallback(() => setSelectedId(null), []);
    const missions = state.status === "ready" ? state.missions : [];
    const selected = missions.find(mission => mission.id === selectedId);

    const list = (
        <section aria-labelledby={titleId} aria-busy={state.status === "loading" || isClaiming} className={`npc-mission-list flex h-full min-h-0 flex-col text-[#f3e7cd] ${missionAccentClasses[character.reino ?? "jinno"]}`}>
            <h2 id={titleId} className="mb-3 shrink-0 border-b border-[#a18147]/40 pb-2 text-center font-metin text-xl text-[#f5d28a]">Misiones disponibles</h2>
            {state.status === "loading" && <p className="text-center text-sm text-stone-300">Obteniendo misiones...</p>}
            {state.status === "error" && (
                <div role="alert" className="text-center text-sm">
                    <p>No se pudieron obtener las misiones.</p>
                    <button type="button" onClick={retry} className="mt-2 cursor-pointer text-amber-200 underline">Reintentar</button>
                </div>
            )}
            {state.status === "ready" && missions.length === 0 && <p className="text-center text-sm text-stone-300">{npcName} no tiene misiones disponibles.</p>}
            {missions.length > 0 && (
                <ul aria-label={`Misiones disponibles: ${npcName}`} className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-1 pr-2">
                    {missions.map(mission => (
                        <li key={mission.id}>
                            <MissionCard mission={mission} isSelected={mission.id === selectedId} onSelect={() => setSelectedId(mission.id)} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );

    if (onClose) return (
        <NpcMissionModalFrame character={character} titleId={titleId} viewKey={selected?.id ?? null} isPending={isClaiming} onClose={onClose}>
            {selected ? <>
                <MissionDetail character={character} mission={selected} accept={accept} isClaiming={isClaiming} titleId={titleId} />
                <div className="border-t border-[#a18147]/40 px-6 py-3">
                    <button type="button" onClick={closeDetail} disabled={isClaiming} className="cursor-pointer text-sm text-[#f5d28a] hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-50">← Volver a misiones</button>
                </div>
            </> : <div className="npc-mission-menu">{list}</div>}
        </NpcMissionModalFrame>
    );

    return <>{list}{selected && <NpcMissionModal key={selected.id} character={character} mission={selected} accept={accept} isPending={isClaiming} onClose={closeDetail} />}</>;
};
