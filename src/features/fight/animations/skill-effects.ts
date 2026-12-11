import type { SpritesheetConfig } from "../../../shared/animations/spritesheet/SpritesheetEffect";

export type SkillEffectMode = "target" | "caster" | "projectile";
export type SkillEffectDirection = "right" | "left";

export interface SkillEffectConfig extends SpritesheetConfig {
    mode: SkillEffectMode;
    width: number;
    height: number;
    /** Visual size as a percentage of width/height. Defaults to 100. */
    scalePercent?: number;
    /** Per-hit percentages of the spritesheet duration (1–100). Empty: hits after the animation. */
    hitTimings?: readonly number[];
    anchorX: number;
    anchorY: number;
    /** Direction of the original artwork. Defaults to ally → enemy (right). */
    originalDirection?: SkillEffectDirection;
    /** Fraction of the sequence spent forming at the caster before travelling. */
    launchFraction?: number;
}

const SKILL_EFFECTS: Partial<Record<number, SkillEffectConfig>> = {
    // UNIQUE_ID_SKILLS names/IDs from netim2-shared. Latest supplied variant per skill.
    1: { // GOLPE_OSCURO
        src: "/spritesheets/sura/golpe-oscuro-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 240, height: 240, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    2: { // ESPIRITU_DE_LA_LLAMA
        src: "/spritesheets/sura/espiritu-llama-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 240, height: 240, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    3: { // GOLPE_ESPIRITUAL
        src: "/spritesheets/sura/golpe-espiritual-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 240, height: 240, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    4: { // GOLPE_DE_LLAMA
        src: "/spritesheets/sura/golpe-llama-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: .85,
    },
    5: { // ORBE_OSCURO
        src: "/spritesheets/sura/orbe-oscuro-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 260, height: 260, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    7: { // GOLPE_DE_DEDO
        src: "/spritesheets/sura/golpe-dedo-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: .65,
    },
    8: { // REMOLINO_DRAGON
        src: "/spritesheets/sura/remolino-dragon-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: .85,
    },
    9: { // ANULAR_MAGIA
        src: "/spritesheets/sura/anular-magia-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 240, height: 240, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    13: { // CORTE_DE_TRES_MANERAS
        src: "/spritesheets/guerrero/corte-3-maneras-24-v3.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 256, height: 256, anchorX: .5, anchorY: .7,
    },
    14: { // ROCIADA
        src: "/spritesheets/guerrero/rociada-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 300, height: 300, anchorX: .5, anchorY: .64,
    },
    15: { // GIRO_DE_ESPADA
        src: "/spritesheets/guerrero/giro-espada-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: .65,
    },
    18: { // PULSO_ESPIRITUAL
        src: "/spritesheets/guerrero/pulso-espiritual-24-v4.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
    },
    19: { // GOLPE
        src: "/spritesheets/guerrero/golpe-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: 220 / 256,
    },
    20: { // TOCON
        src: "/spritesheets/guerrero/tocon-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100,
        hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: 175 / 256,
    },
    21: { // GOLPE_DE_ESPADA
        src: "/spritesheets/guerrero/golpe-espada-24-v3.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 70,
        hitTimings: [80],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
        launchFraction: 6 / 24,
    },
    23: { // EMBOSCADA
        src: "/spritesheets/ninja/emboscada-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 60, hitTimings: [60],
        width: 280, height: 280, anchorX: .5, anchorY: .8,
    },
    24: { // DAGA_RODANTE
        src: "/spritesheets/ninja/daga-rodante-24-v4.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 60, hitTimings: [33, 66, 99],
        width: 280, height: 280, anchorX: .5, anchorY: .65,
    },
    25: { // NUBE_TOXICA
        src: "/spritesheets/ninja/nube-toxica-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 60, hitTimings: [80],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
        launchFraction: 6 / 24,
    },
    26: { // ATAQUE_RAPIDO
        src: "/spritesheets/ninja/ataque-rapido-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 60, hitTimings: [80],
        width: 280, height: 280, anchorX: .8, anchorY: .65,
    },
    28: { // DISPARO_REPETIDO
        src: "/spritesheets/ninja/tiro-repetido-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 60, hitTimings: [99],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
        launchFraction: 4 / 24,
    },
    29: { // FLECHA_DE_FUEGO
        src: "/spritesheets/ninja/flecha-fuego-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 60,
        hitTimings: [80],
        width: 280, height: 280, anchorX: 225 / 256, anchorY: .5,
        launchFraction: 6 / 24,
    },
    30: { // FLECHA_VENENOSA
        src: "/spritesheets/ninja/flecha-veneno-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 60, hitTimings: [80],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
        launchFraction: 4 / 24,
    },
    31: { // LLUVIA_DE_FLECHAS
        src: "/spritesheets/ninja/lluvia-flechas-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 300, height: 300, anchorX: .5, anchorY: .85,
    },
    33: { // LLAMADA_RELAMPAGO
        src: "/spritesheets/chaman/llamada-relampago-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "target", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 280, height: 280, anchorX: .5, anchorY: .85,
    },
    34: { // TIRO_RELAMPAGO
        src: "/spritesheets/chaman/tiro-relampago-proyectil-24.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 260, height: 260, anchorX: .5, anchorY: .5,
        launchFraction: 6 / 24,
    },
    35: { // GARRA_RELAMPAGO
        src: "/spritesheets/chaman/garra-relampago-24-v2.png",
        columns: 6, rows: 4, frameCount: 24, fps: 16,
        mode: "projectile", originalDirection: "right",
        scalePercent: 100, hitTimings: [80],
        width: 280, height: 280, anchorX: .86, anchorY: .5,
        launchFraction: 8 / 24,
    },
    39: {
        src: "/spritesheets/chaman/dragon-projectile-39-v2.webp",
        columns: 4,
        rows: 6,
        frameCount: 24,
        fps: 16,
        mode: "projectile",
        originalDirection: "right",
        width: 280,
        scalePercent: 100,
        hitTimings: [80],
        height: 160,
        anchorX: 0.817,
        anchorY: 0.5,
        launchFraction: 4 / 24,
    },
    40: {
        src: "/spritesheets/chaman/flying-talisman-40.webp",
        columns: 4,
        rows: 6,
        frameCount: 24,
        fps: 16,
        mode: "projectile",
        originalDirection: "right",
        width: 240,
        scalePercent: 100,
        hitTimings: [80],
        height: 162,
        anchorX: 0.73,
        anchorY: 0.52,
        launchFraction: 4 / 24,
    },
    41: {
        src: "/spritesheets/chaman/dragon-fire-41-clean.webp",
        columns: 6,
        rows: 4,
        frameCount: 24,
        fps: 16,
        frameWeights: Array.from({ length: 24 }, (_, index) =>
            index >= 8 && index <= 15 ? 2 : 1),
        mode: "target",
        originalDirection: "right",
        width: 256,
        scalePercent: 100,
        hitTimings: [80],
        height: 256,
        anchorX: 0.5,
        anchorY: 0.86,
    },
};

export const getSkillEffect = (
    skillId: number,
    mode?: SkillEffectMode,
): SkillEffectConfig | undefined => {
    const effect = SKILL_EFFECTS[skillId];
    return effect && mode ? { ...effect, mode } : effect;
};
