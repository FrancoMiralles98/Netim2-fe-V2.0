import { useId, useState } from "react";
import type { CharacterSession, IdMissionsList, MissionListEntry, ReinosNames } from "netim2-shared";
import type { MissionListState } from "../../hooks/useCharacterMissions";
import { MissionCard } from "./MissionCard";
import { MissionDetail } from "./MissionDetail";
import { missionAccentClasses as kingdomAccent } from "./mission-theme";
import "./mission-journal.css";

const filters = [
    { value: "all", label: "Todas" },
    { value: "main", label: "Principales" },
    { value: "side", label: "Secundarias" },
] as const;

type MissionFilter = typeof filters[number]["value"];

const activeFilterColors: Record<ReinosNames, string> = {
    shinsoo: "border-red-200/60 [--filter-base:#230f12]",
    jinno: "border-sky-200/60 [--filter-base:#0c1721]",
    chunjo: "border-yellow-200/60 [--filter-base:#241c0d]",
};

const activeFilterSurface = [
    "bg-[var(--filter-base)]",
    "bg-[radial-gradient(ellipse_66%_80%_at_50%_108%,var(--mission-accent),transparent_85%),radial-gradient(ellipse_64%_65%_at_50%_-10%,color-mix(in_srgb,var(--mission-accent)_55%,transparent),transparent_90%)]",
    "text-[#fff4dc] [text-shadow:0_2px_3px_#000]",
    "shadow-[inset_0_0_0_1px_#ffffff2e,inset_0_0_6px_#0009,0_2px_3px_#000a]",
].join(" ");

export interface MissionJournalProps {
    character: Pick<CharacterSession, "id" | "reino" | "exp_next_lv" | "lv" | "raza"> & Partial<Pick<CharacterSession, "mission_option">>;
}

interface MissionJournalViewProps extends MissionJournalProps {
    state: MissionListState;
    retry: () => void;
    claim?: (mission: MissionListEntry) => Promise<void>;
    accept?: (mission: MissionListEntry) => Promise<void>;
    isClaiming: boolean;
    title?: string;
    emptyMessage?: string;
}

export const MissionJournalView = ({ character, state, retry, claim, accept, isClaiming, title = "Diario de misiones", emptyMessage = "No tenés misiones en progreso." }: MissionJournalViewProps) => {
    const { reino } = character;

    const titleId = useId();
    const [filter, setFilter] = useState<MissionFilter>("all");
    const [selectedId, setSelectedId] = useState<IdMissionsList>();
    const palette = reino ?? "jinno";

    const missions = state.status === "ready" ? state.missions : [];
    const visibleMissions = missions.filter((mission) => filter === "all" || mission.category === filter);
    const selected = visibleMissions.find((mission) => mission.id === selectedId) ?? visibleMissions[0];

    return (
        <section
            aria-labelledby={titleId}
            aria-busy={state.status === "loading" || isClaiming}
            className={`relative aspect-[4/3] w-[1100px] justify-self-center bg-[length:100%_100%] bg-no-repeat px-16 pt-14 pb-12 text-[#f3e7cd] ${kingdomAccent[palette]}`}
            style={{ backgroundImage: reino ? `url('/game/modal-${reino}-rectangular.png')` : undefined }}
        >
            <header className="mb-6 flex items-center justify-center gap-3">
                <img src="/utils/missions/hr-row-mission-l.png" alt="" className="h-auto w-28" />
                <h2 id={titleId} className="font-metin text-center text-3xl font-semibold uppercase text-[#f5d28a] [text-shadow:0_2px_3px_#000]">
                    {title}
                </h2>
                <img src="/utils/missions/hr-row-mission-r.png" alt="" className="h-auto w-28" />
            </header>

            <div className="grid grid-cols-[minmax(0,38fr)_minmax(0,62fr)] items-start gap-4">
                <aside aria-label="Lista de misiones" className="flex flex-col self-stretch">
                    <div role="group" aria-label="Filtrar misiones" className="mb-2 flex flex-wrap gap-1.5">
                        {filters.map(({ value, label }) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={filter === value}
                                onClick={() => {
                                    setFilter(value);
                                    if (selected && value !== "all" && selected.category !== value) {
                                        setSelectedId(undefined);
                                    }
                                }}
                                className={`flex-1 cursor-pointer rounded-t-md border px-2 py-1.5 font-serif text-sm ${filter === value
                                    ? `${activeFilterSurface} ${activeFilterColors[palette]}`
                                    : "border-stone-500/60 bg-linear-to-b from-[#232528] to-[#0b0c0d] hover:border-[#bfa06a]"}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    <div className="relative isolate aspect-[500/678] grow p-3">
                        <span aria-hidden="true" className="mission-list-panel-frame" />
                        {state.status === "error" && (
                            <div role="alert" className="text-sm">
                                <p>No se pudieron obtener las misiones.</p>
                                <button type="button" onClick={retry} className="mt-2 cursor-pointer text-amber-200 underline">Reintentar</button>
                            </div>
                        )}
                        {state.status === "ready" && visibleMissions.length === 0 && (
                            <p className="text-sm">
                                {missions.length === 0 ? emptyMessage : "No hay misiones en esta categoría."}
                            </p>
                        )}
                        {visibleMissions.length > 0 && (
                            <ul className="custom-scrollbar max-h-[29rem] space-y-1.5 overflow-y-auto pr-1">
                                {visibleMissions.map((mission) => {
                                    const isSelected = selected?.id === mission.id;
                                    return (
                                        <li key={mission.id}>
                                            <MissionCard mission={mission} isSelected={isSelected} onSelect={() => setSelectedId(mission.id)} />
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </aside>

                {selected && (
                    <MissionDetail character={character} mission={selected} claim={claim} accept={accept} isClaiming={isClaiming} />
                )}
            </div>
        </section>
    );
};
