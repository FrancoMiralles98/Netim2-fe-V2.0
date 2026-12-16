import { useCharacterMissions } from "../../hooks/useCharacterMissions";
import { MissionJournalView, type MissionJournalProps } from "./MissionJournalView";

export const MissionJournal = ({ character }: MissionJournalProps) => {
    const { state, retry, claim, isClaiming } = useCharacterMissions(character.id);
    return <MissionJournalView character={character} state={state} retry={retry} claim={claim} isClaiming={isClaiming} />;
};