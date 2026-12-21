import { useId, useState } from "react";
import type { MissionOwner } from "netim2-shared";
import type { MissionJournalProps } from "./MissionJournalView";
import { useCharacterSession } from "../../../characterSession/hooks/useCharacterSession";
import { NpcMissions } from "./NpcMissions";
import { NpcMissionBadges } from "../navigation/NpcMissionBadges";
import { TutorialMissionPulse } from "../../../../shared/animations/missions/mission-notice/TutorialMissionPulse";
import "./npc-missions-button.css";

interface NpcMissionsButtonProps extends MissionJournalProps {
    owner: MissionOwner;
    npcName: string;
    disabled?: boolean;
}

export const NpcMissionsButton = ({ character, owner, npcName, disabled = false }: NpcMissionsButtonProps) => {
    const { gameConfig } = useCharacterSession();
    const [showMissions, setShowMissions] = useState(false);
    const buttonId = useId();
    const missions = gameConfig?.missions ?? [];
    const hasTutorialMissions = missions.some(mission => mission.owner === owner && mission.category === "tutorial");

    return <>
        <button type="button" aria-haspopup="dialog" disabled={disabled} onClick={() => setShowMissions(true)}
            data-mission-tutorial={hasTutorialMissions || undefined} className="npc-missions-button">
            <svg aria-hidden="true" className="mission-button-surface npc-missions-button-frame" viewBox="0 0 240 44" preserveAspectRatio="none">
                <defs>
                    <linearGradient id={`${buttonId}-surface`} x2="0" y2="1">
                        <stop stopColor="#575757" /><stop offset=".22" stopColor="#333333" /><stop offset=".65" stopColor="#1c1c1c" /><stop offset="1" stopColor="#414141" />
                    </linearGradient>
                    <linearGradient id={`${buttonId}-border`} x2="0" y2="1">
                        <stop stopColor="#eed1a0" /><stop offset=".25" stopColor="#79542e" /><stop offset=".55" stopColor="#c39b61" /><stop offset=".8" stopColor="#76502b" /><stop offset="1" stopColor="#d3ae74" />
                    </linearGradient>
                </defs>
                <path d="M17 5H223L228 10L232 12L231 17L236 22L231 27L232 32L228 34L223 39H17L12 34L8 32L9 27L4 22L9 17L8 12L12 10Z" fill={`url(#${buttonId}-surface)`} stroke="#21170f" strokeWidth="4" />
                <path d="M17 5H223L228 10L232 12L231 17L236 22L231 27L232 32L228 34L223 39H17L12 34L8 32L9 27L4 22L9 17L8 12L12 10Z" fill="none" stroke={`url(#${buttonId}-border)`} strokeWidth="2" />
                <path d="M22 9H218M22 35H218" stroke="#bd985d" strokeWidth=".7" opacity=".8" />
                <g fill="none" stroke={`url(#${buttonId}-border)`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 7C9 5 17 14 8 14C16 18 3 21 10 25C5 31 17 28 14 36L22 37M17 12C23 17 10 15 12 21C14 25 19 17 20 23C21 28 13 27 17 32" />
                    <path transform="translate(240 0) scale(-1 1)" d="M20 7C9 5 17 14 8 14C16 18 3 21 10 25C5 31 17 28 14 36L22 37M17 12C23 17 10 15 12 21C14 25 19 17 20 23C21 28 13 27 17 32" />
                </g>
            </svg>
            <span className="relative font-metin text-[18px] text-[#f5d28a]">Misiones</span>
            {hasTutorialMissions && <TutorialMissionPulse />}
            <NpcMissionBadges missions={missions} owner={owner} />
        </button>
        {showMissions && <NpcMissions character={character} owner={owner} npcName={npcName} onClose={() => setShowMissions(false)} />}
    </>;
};
