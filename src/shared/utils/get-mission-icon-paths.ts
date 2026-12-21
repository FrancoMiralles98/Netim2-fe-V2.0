import type { MissionCategory } from "netim2-shared";

export interface MissionIconPaths {
    cerrado: string;
    abierto: string;
}

const MISSION_ICONS = {
    main: {
        cerrado: "/icons/missions/panfleto-rojo.png",
        abierto: "/icons/missions/panfleto-abierto-rojo.png",
    },
    side: {
        cerrado: "/icons/missions/panfleto-verde.png",
        abierto: "/icons/missions/panfleto-abierto-verde.png",
    },
    tutorial: {
        cerrado: "/icons/missions/panfleto-azul.png",
        abierto: "/icons/missions/panfleto-abierto-azul.png",
    },
} as const satisfies Record<MissionCategory, MissionIconPaths>;

export const getMissionIconPaths = (category: MissionCategory): MissionIconPaths => MISSION_ICONS[category];
