import type { GameConfigResponse, MissionCategory, MissionOwner } from "netim2-shared";
import { getMissionIconPaths } from "../../../../shared/utils/get-mission-icon-paths";
import { MissionPamphletGlint } from "../../../../shared/animations/missions/mission-notice/MissionPamphletGlint";

const CATEGORY_ORDER: MissionCategory[] = ["main", "side", "tutorial"];
const LABELS: Record<MissionCategory,string> = {
    main: "Misiones principales disponibles",
    side: "Misiones secundarias disponibles",
    tutorial: "Misiones de tutorial disponibles",
};

export const NpcMissionBadges = ({ missions, owner }: { missions: GameConfigResponse["missions"]; owner: MissionOwner }) => {
    const categories = new Set(missions.filter(mission => mission.owner === owner).map(mission => mission.category));
    if (categories.size === 0) return null;
    return <span className="pointer-events-none absolute -top-[3px] right-0 z-20 flex items-center gap-[2px]">
        {CATEGORY_ORDER.filter(category => categories.has(category)).map(category => <MissionPamphletGlint key={category}><img
            src={getMissionIconPaths(category).cerrado}
            alt={LABELS[category]}
            title={LABELS[category]}
            className="size-5 shrink-0 object-contain drop-shadow-[0_1px_2px_#000]"
        /></MissionPamphletGlint>)}
    </span>;
};
