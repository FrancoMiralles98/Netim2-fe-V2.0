import type { MissionJournalProps } from "../game/components/missions/MissionJournalView";
import { NpcMissions } from "../game/components/missions/NpcMissions";

export const CapitanMissions = ({ character }: MissionJournalProps) => (
    <NpcMissions character={character} owner="capitan" npcName="El Capitán" />
);
