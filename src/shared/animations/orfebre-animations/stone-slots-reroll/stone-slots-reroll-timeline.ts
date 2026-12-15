import { THREAD_REVEAL } from "../energy-thread-reveal";

export const SLOT_REROLL = { retract: .65, minWait: 2.5, breakDuration: .65, celebrate: 1.55 } as const;
export const getSlotRerollWaitStart = (maxSlots: number) => SLOT_REROLL.retract
    + THREAD_REVEAL.delay + THREAD_REVEAL.duration + Math.max(0, maxSlots - 1) * THREAD_REVEAL.stagger + THREAD_REVEAL.arrivalDuration;

export const getSlotRerollPhase = (elapsed: number, maxSlots: number, resultSlots: number | null, receivedAt: number | null) => {
    const waitStart = getSlotRerollWaitStart(maxSlots);
    const resultStart = receivedAt === null || resultSlots === null ? Infinity : Math.max(receivedAt, waitStart + SLOT_REROLL.minWait);
    if (elapsed < SLOT_REROLL.retract) return { type: "retract" as const, age: elapsed };
    if (elapsed < waitStart) return { type: "reveal" as const, age: elapsed - SLOT_REROLL.retract };
    if (elapsed < resultStart) return { type: "wait" as const, age: elapsed - waitStart };
    const age = elapsed - resultStart;
    const removed = maxSlots - (resultSlots ?? 0);
    if (age < removed * SLOT_REROLL.breakDuration) return {
        type: "break" as const, age: age % SLOT_REROLL.breakDuration,
        index: maxSlots - 1 - Math.floor(age / SLOT_REROLL.breakDuration),
    };
    const celebrationAge = age - removed * SLOT_REROLL.breakDuration;
    return { type: celebrationAge < SLOT_REROLL.celebrate ? "celebrate" as const : "done" as const, age: celebrationAge };
};
