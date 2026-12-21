import type { CharacterSession, IdMissionsList, MissionListEntry } from "netim2-shared";

export type TutorialSection = "perfil" | "explorar" | "misiones" | "herrero" | "habilidades" | "general" | "encantador" | "orfebre";
export interface TutorialInstruction {
    id: string;
    title: string;
    description: string;
    section: TutorialSection;
    action: string;
    targets: readonly string[];
    progress?: { count: number; total: number };
    contextualMessages?: Readonly<Record<string, { title: string; description: string }>>;
}

export interface TutorialDefinition {
    missionId: IdMissionsList;
    title: string;
    steps: readonly { id: string; label: string }[];
    hints: Readonly<Record<string, string>>;
    getInstruction: (mission: MissionListEntry, character?: CharacterSession) => TutorialInstruction | null;
    tips?: readonly TutorialTipDefinition[];
}

export interface TutorialTipDefinition {
    id: string;
    instructionId: string;
    section: TutorialSection;
    target: string;
    title: string;
    description: string;
    details: readonly { label: string; value: string; target?: string; placement?: "above"; optional?: boolean }[];
    placement?: "left";
    stepByStep?: boolean;
    footer?: string;
}
