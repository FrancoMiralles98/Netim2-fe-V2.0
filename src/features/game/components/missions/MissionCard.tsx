import type { MissionListEntry } from "netim2-shared";
import { getMissionIconPaths } from "../../../../shared/utils/get-mission-icon-paths";
import "./mission-journal.css";

const missionStatusLabels: Record<MissionListEntry["status"], string> = {
    available: "Disponible",
    in_progress: "En curso",
    ready_to_claim: "Por reclamar",
    failed: "Fallida",
    reward_claimed: "Reclamada",
};

const missionCategoryLabels: Record<MissionListEntry["category"], string> = {
    main: "Principal", side: "Secundaria", tutorial: "Tutorial",
};

export const MissionStatusBadge = ({ status, category }: Pick<MissionListEntry, "status" | "category">) => (
    <span data-mission-category={category} className="mission-status-badge inline-block rounded-full border px-2 py-0.5 text-xs">
        {missionStatusLabels[status]}
    </span>
);

interface MissionCardProps {
    mission: MissionListEntry;
    isSelected: boolean;
    onSelect: () => void;
}
export const MissionCard = ({ mission, isSelected, onSelect }: MissionCardProps) => (
    <button
        type="button"
        data-mission-category={mission.category}
        data-mission-status={mission.status}
        aria-pressed={isSelected}
        onClick={onSelect}
        className={`mission-card group/mission flex w-full cursor-pointer items-center gap-2 rounded border p-2 text-left ${isSelected
            ? "mission-card-glow"
            : "mission-card-idle border-stone-500/50 bg-linear-to-br from-[#1c1d1e] to-[#101112]"}`}
    >
        <span aria-hidden="true" className="relative block size-11 shrink-0">
            <img
                src={getMissionIconPaths(mission.category).cerrado}
                alt=""
                className={`absolute inset-0 size-full object-contain ${isSelected ? "hidden" : "group-hover/mission:hidden group-focus-visible/mission:hidden"}`}
            />
            <img
                src={getMissionIconPaths(mission.category).abierto}
                alt=""
                className={`absolute inset-0 size-full object-contain ${isSelected ? "block" : "hidden group-hover/mission:block group-focus-visible/mission:block"}`}
            />
        </span>
        <span className="min-w-0 space-y-1">
            <span className="block font-serif text-sm font-semibold sm:text-base"><span className="mission-card-category">[{missionCategoryLabels[mission.category]}]</span> {mission.name}</span>
            <MissionStatusBadge status={mission.status} category={mission.category} />
        </span>
    </button>
);
