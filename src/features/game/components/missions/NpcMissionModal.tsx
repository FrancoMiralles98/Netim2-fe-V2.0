import { useId } from "react";
import type { MissionListEntry } from "netim2-shared";
import type { MissionJournalProps } from "./MissionJournalView";
import { MissionDetail } from "./MissionDetail";
import { NpcMissionModalFrame } from "./NpcMissionModalFrame";

interface NpcMissionModalProps extends MissionJournalProps {
    mission: MissionListEntry;
    accept: (mission: MissionListEntry) => Promise<void>;
    isPending: boolean;
    onClose: () => void;
}

export const NpcMissionModal = ({ character, mission, accept, isPending, onClose }: NpcMissionModalProps) => {
    const titleId = useId();
    return <NpcMissionModalFrame character={character} titleId={titleId} isPending={isPending} onClose={onClose}>
        <MissionDetail character={character} mission={mission} accept={accept} isClaiming={isPending} titleId={titleId} />
    </NpcMissionModalFrame>;
};
