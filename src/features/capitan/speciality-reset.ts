import type { CharacterSession } from "netim2-shared";

// Backend: skill-progression-limits.config.ts establece N máximo 16;
// M/G/P reintegran los 17 puntos necesarios para alcanzar M1, sin materiales.
const POINTS_TO_MASTER = 17;
export const getSpecialityRefundPoints = (skills: CharacterSession["hab"]): number =>
    skills.reduce((total, skill) => total + (skill.mastery === "N" ? skill.lv : POINTS_TO_MASTER), 0);
