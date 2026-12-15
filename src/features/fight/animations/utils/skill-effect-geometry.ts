import type { SkillEffectDirection, SkillEffectMode } from "../skill-effects";

export interface EffectPoint {
    x: number;
    y: number;
}

export const getProjectileKeyframes = (
    source: EffectPoint,
    target: EffectPoint,
    launchFraction = 0,
): Keyframe[] => [
    { transform: `translate(${source.x}px, ${source.y}px)`, offset: 0 },
    { transform: `translate(${source.x}px, ${source.y}px)`, offset: launchFraction },
    { transform: `translate(${target.x}px, ${target.y}px)`, offset: 0.8 },
    { transform: `translate(${target.x}px, ${target.y}px)`, offset: 1 },
];

export const getProjectileAngle = (source: EffectPoint, target: EffectPoint): number =>
    Math.atan2(target.y - source.y, target.x - source.x) * 180 / Math.PI;

/** Reflect around the configured anchor, keeping the artwork upright. */
export const getSkillEffectOrientation = (
    source: EffectPoint,
    target: EffectPoint,
    mode: SkillEffectMode,
    originalDirection: SkillEffectDirection = "right",
): string => {
    const facingLeft = target.x < source.x;
    const scaleX = facingLeft !== (originalDirection === "left") ? -1 : 1;
    const angle = mode === "projectile" ? getProjectileAngle(source, target) : 0;
    const tilt = angle > 90 ? angle - 180 : angle < -90 ? angle + 180 : angle;
    return `rotate(${tilt}deg) scaleX(${scaleX})`;
};
