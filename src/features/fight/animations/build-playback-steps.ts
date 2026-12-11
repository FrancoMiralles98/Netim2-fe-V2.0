import type { CombatAttackPlayback, CombatHitResult, FightPlaybackPayload } from "netim2-shared";
import type { PlaybackEventEntry } from "./animations.types";
import { getSkillEffect } from "./skill-effects";

interface StepContext {
    turnNumber: number;
    fighterId: string;
    targetId: string;
}

export type AtomicPlaybackStep =
    | { type: "event"; entry: PlaybackEventEntry; fast: boolean }
    | (StepContext & { type: "modifiers"; attack: CombatAttackPlayback })
    | (StepContext & { type: "hit"; hit: CombatHitResult; totalHits: number })
    | (StepContext & { type: "hit-status"; hit: CombatHitResult });

export type PlaybackStep = AtomicPlaybackStep | { type: "skill-attack"; steps: AtomicPlaybackStep[] };

const groupSkillAttack = (steps: AtomicPlaybackStep[]): PlaybackStep[] => {
    const start = steps.findIndex(step => step.type === "event"
        && step.entry.event.type === "action_selected"
        && step.entry.event.action.type === "use_damage_skill"
        && getSkillEffect(step.entry.event.action.skillId));
    let end = -1;
    for (let index = start + 1; index < steps.length; index++) {
        if (steps[index].type === "hit" || steps[index].type === "hit-status") end = index;
    }
    if (start < 0 || end < start) return steps;
    return [...steps.slice(0, start), { type: "skill-attack", steps: steps.slice(start, end + 1) }, ...steps.slice(end + 1)];
};

/** Sustituye las consecuencias de cada ataque por sus snapshots sin duplicar los eventos legacy. */
export const buildPlaybackSteps = (payload: FightPlaybackPayload): PlaybackStep[] =>
    payload.turns.flatMap(turn => turn.fighterTurns.flatMap(fighterTurn => {
        const steps: AtomicPlaybackStep[] = [];
        const { attack } = fighterTurn;
        const context = { turnNumber: turn.turnNumber, fighterId: fighterTurn.fighterId, targetId: fighterTurn.targetId };
        let actionStarted = false;
        let hitsStarted = false;
        let modifiersShown = false;
        const insertedHits = new Set<number>();

        for (const event of fighterTurn.events) {
            if (event.type === "action_selected") actionStarted = true;
            if (attack && event.type === "hit_resolved") {
                hitsStarted = true;
                const hit = attack.hits.find(current => current.hitIndex === event.hitIndex);
                if (!hit || insertedHits.has(hit.hitIndex)) continue;
                if (!modifiersShown) {
                    steps.push({ type: "modifiers", ...context, attack });
                    modifiersShown = true;
                }
                steps.push({ type: "hit", ...context, hit, totalHits: attack.modifiers.executedHitCount });
                if (hit.statusEffects.length > 1) {
                    steps.push({ type: "hit-status", ...context, hit });
                }
                insertedHits.add(hit.hitIndex);
                continue;
            }
            if (attack && actionStarted && event.type === "double_hit_triggered") continue;
            if (attack && hitsStarted && (
                event.type === "damage_resolved" || event.type === "healing_resolved"
                || event.type === "status_effect_applied" || event.type === "status_effect_updated"
                || event.type === "status_effect_resisted" || event.type === "status_effect_stack_proc"
            )) continue;
            steps.push({
                type: "event",
                entry: { ...context, fightId: payload.fightId, event },
                fast: Boolean(attack && actionStarted),
            });
        }
        return groupSkillAttack(steps);
    }));
