import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));

// Virtual React state and timer let us exercise the real playback loop, including
// pause/reset/speed, without waiting for a complete fight in wall-clock time.
const createPlayback = (timings, { skillId = 13, hitCount = 3, missingSheet = false } = {}) => {
    let now = 0, done = false, failure;
    const timers = [], states = [], refs = [], cache = new Map();
    const snapshots = [], visuals = [], seen = new Set();
    const react = {
        useState(initial) {
            const index = states.length;
            states.push(typeof initial === "function" ? initial() : initial);
            return [states[index], value => {
                states[index] = typeof value === "function" ? value(states[index]) : value;
                if (index === 0) snapshots.push({ at: now, fighters: states[index] });
                if (index === 1) for (const visual of states[index].hitVisuals ?? []) {
                    if (!seen.has(visual.id)) { seen.add(visual.id); visuals.push({ at: now, visual }); }
                }
            }];
        },
        useRef(value) { const ref = { current: value }; refs.push(ref); return ref; },
        useMemo(fn) { return fn(); },
        useEffect() {},
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText;
        vm.runInNewContext(code, {
            exports, structuredClone, performance: { now: () => now },
            setTimeout: callback => timers.push(callback),
            require(name) {
                if (name === "react") return react;
                const resolved = path.resolve(path.dirname(filename), name + ".ts");
                const module = load(resolved);
                if (resolved.endsWith(path.sep + "skill-effects.ts")) return {
                    ...module,
                    getSkillEffect: id => missingSheet ? undefined : module.getSkillEffect(id) ? { ...module.getSkillEffect(id), hitTimings: timings } : undefined,
                };
                return module;
            },
        });
        return exports;
    };
    const fighters = ["ally", "enemy"].map(fighterId => ({
        fighterId, alive: true, resources: { hp: { current: 100 }, mana: { current: 100 } }, activeEffects: new Map(),
    }));
    const hits = Array.from({ length: hitCount }, (_, hitIndex) => ({
        hitIndex, attackerId: "ally", targetId: "enemy", outcome: "hit", critical: false, penetrating: false,
        components: [{ componentIndex: 0, damageType: "physical", appliedDamage: 10 }],
        healing: { effectiveHealing: 3 }, reflectedDamage: 2,
        statusEffects: ["veneno", "desmayo"].map(effectId => ({
            effectId, applied: true, resisted: false, changes: [], after: { sourceFighterId: "ally", remainingTurns: 2 },
        })),
        attackerHpAfter: 100 - hitIndex, targetHpAfter: 90 - hitIndex * 10,
        attackerDefeated: false, targetDefeated: false,
    }));
    const modifiers = { plannedHitCount: hitCount, executedHitCount: hitCount, damageMultiplierPerHit: 1, damageModifierApplied: false };
    const payload = { fightId: "fight", turns: [{ turnNumber: 1, fighterTurns: [{
        fighterId: "ally", targetId: "enemy", attack: { modifiers, hits }, events: [
            { type: "action_selected", action: { type: "use_damage_skill", skillId } },
            { type: "resource_changed", resource: "mana", previousValue: 100, currentValue: 90, amount: 10 },
            ...hits.flatMap(hit => [
                { type: "hit_resolved", hitIndex: hit.hitIndex },
                { type: "damage_resolved" }, { type: "healing_resolved" }, { type: "status_effect_applied" },
            ]),
        ],
    }] }] };
    const { useFightPlayBack } = load(path.join(directory, "hook/useFightPlayBack.ts"));
    const hook = useFightPlayBack({ initialFighters: fighters, events: payload });
    const run = hook.play().then(() => { done = true; }, error => { failure = error; done = true; });
    const step = async () => {
        for (let index = 0; index < 40; index++) await Promise.resolve();
        if (timers.length) { now += 16; timers.shift()(); }
        for (let index = 0; index < 40; index++) await Promise.resolve();
        if (failure) throw failure;
    };
    const finish = async () => {
        for (let index = 0; index < 1000 && !done; index++) await step();
        assert.equal(done, true, "playback must finish"); await run;
    };
    return { hook, snapshots, visuals, states, step, finish, get now() { return now; } };
};

test("cada golpe coordina daño, curación, reflejo y estados con el spritesheet", async () => {
    const playback = createPlayback([50, 60, 100]);
    await playback.finish();
    const damage = playback.visuals.filter(({ visual }) => visual.type === "value" && visual.fighterId === "enemy");
    assert.equal(damage.length, 3, "legacy consequences must not duplicate hits");
    for (const [index, expected] of [750, 900, 1500].entries()) {
        const at = damage[index].at;
        assert.ok(at >= expected && at < expected + 32, `${at} should match ${expected}`);
        assert.equal(playback.visuals.filter(entry => entry.at === at && entry.visual.type === "value").length, 3);
        assert.ok(playback.visuals.some(entry => entry.at === at && entry.visual.parts?.length === 2));
        const snapshot = playback.snapshots.find(entry => entry.at === at);
        assert.equal(snapshot.fighters[1].resources.hp.current, 90 - index * 10);
        assert.equal(snapshot.fighters[1].activeEffects.size, 2);
    }
    assert.equal(playback.visuals.find(entry => entry.visual.animation?.type === "resource_changed").at, 0);
});

test("porcentajes iguales muestran todos los golpes en el mismo instante", async () => {
    const playback = createPlayback([50, 50, 50]); await playback.finish();
    const damage = playback.visuals.filter(({ visual }) => visual.type === "value" && visual.fighterId === "enemy");
    assert.equal(new Set(damage.map(entry => entry.at)).size, 1);
    assert.equal(playback.states[0][1].resources.hp.current, 70);
});

test("sin configuración se empieza al final con 450ms entre golpes", async () => {
    const playback = createPlayback(undefined); await playback.finish();
    const damage = playback.visuals.filter(({ visual }) => visual.type === "value" && visual.fighterId === "enemy");
    for (const [index, expected] of [1500, 1950, 2400].entries()) assert.ok(Math.abs(damage[index].at - expected) < 32);
});

test("una skill sin spritesheet conserva el flujo de combate y sus consecuencias", async () => {
    const playback = createPlayback([50, 60, 100], { missingSheet: true }); await playback.finish();
    assert.equal(playback.visuals.filter(({ visual }) => visual.type === "value" && visual.fighterId === "enemy").length, 3);
    assert.equal(playback.states[0][1].resources.hp.current, 70);
    assert.equal(playback.states[1].skillEffect, undefined);
});

test("pausar detiene los golpes y cambiar velocidad mantiene los porcentajes", async () => {
    const playback = createPlayback([50, 60, 100]);
    while (playback.now < 320) await playback.step();
    playback.hook.pause();
    for (let index = 0; index < 60; index++) await playback.step();
    assert.equal(playback.visuals.some(entry => entry.visual.animation?.type === "damage"), false);
    playback.hook.changeSpeed(2); await playback.hook.play(); await playback.finish();
    const damage = playback.visuals.filter(({ visual }) => visual.type === "value" && visual.fighterId === "enemy");
    assert.equal(damage.length, 3);
    assert.ok(damage[0].at >= 320 + 960 + (750 - 320) / 2 - 32);
    assert.ok(damage[0].at < 320 + 960 + (750 - 320) / 2 + 32);
});

test("reset cancela los golpes pendientes y borra el spritesheet", async () => {
    const playback = createPlayback([50, 60, 100]);
    while (playback.now < 320) await playback.step();
    playback.hook.reset(); await playback.finish();
    assert.equal(playback.states[1].skillEffect, undefined);
    assert.equal(playback.visuals.some(entry => entry.visual.animation?.type === "damage"), false);
    assert.equal(playback.states[0][1].resources.hp.current, 100);
});
