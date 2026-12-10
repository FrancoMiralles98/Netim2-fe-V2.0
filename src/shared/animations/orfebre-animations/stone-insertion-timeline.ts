export type StoneInsertionResult = "pending" | "success" | "failure";
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const waitPosition = (time: number) => .5 + Math.sin(time * 5.3) * .045 * smooth(clamp(time / .3));
const waitHeat = (time: number) => .5 + .5 * Math.cos(time * Math.PI);

export const getStoneInsertionFrame = (time: number, receivedAt: number | null, result: StoneInsertionResult) => {
    const chargeAt = receivedAt === null ? Infinity : Math.max(.9, receivedAt);
    const releaseAt = chargeAt + .9;
    const waiting = Math.max(0, time - .9);
    const ending = Math.max(0, time - releaseAt);
    const phase = time < .9 ? "travel" : time < chargeAt ? "waiting" : time < releaseAt ? "charging" : "ending";
    const progress = phase === "travel" ? 1 - .5 * smooth(clamp(time / .9))
        : phase !== "ending" ? waitPosition(waiting)
            : result === "success" ? waitPosition(releaseAt - .9) * (1 - smooth(clamp(ending / .65))) : waitPosition(releaseAt - .9);
    const heat = phase === "travel" ? smooth(clamp(time / .9))
        : phase !== "ending" ? waitHeat(waiting)
            : result === "success" ? waitHeat(releaseAt - .9) * (1 - smooth(clamp(ending / .65))) : 1;
    return {
        phase, progress, heat, ending,
        charge: phase === "charging" ? clamp((time - chargeAt) / .9) : 0,
        moving: phase !== "ending" || (result === "success" && ending < .65),
        burst: phase === "ending" && (result === "failure" || ending >= .65),
        complete: result !== "pending" && phase === "ending" && ending >= (result === "success" ? 1.55 : 1.1),
    };
};
