import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";
import { applyMissionAcceptToCharacter, applyMissionListToCharacter } from "../../characterSession/utils/apply-mission-response.ts";

const directory = path.dirname(fileURLToPath(import.meta.url));
const progress = { missionId: 1, attemptId: "attempt", startedAt: "2026-12-16T12:00:00Z", expiresAt: "2026-12-17T12:00:00Z", objectivesProgress: [] };
const mission = { id: 1, owner: "capitan", category: "tutorial", status: "available" };
const character = { id: "character/id", yang: 10, mission_option: { idMissionsDone: [9], missionsInProgress: [] } };
const setup = ({ failAccept = false, failRefresh = false, owner = "capitan", missionOwner = "capitan" } = {}) => {
    const offeredMission = { ...mission, owner: missionOwner };
    const states = [], refs = [], cache = new Map(), requests = [], errors = [], cleanups = [];
    let stateIndex = 0, refIndex = 0, mounted = false, getCount = 0, resolveAccept;
    const pending = new Promise(resolve => { resolveAccept = resolve; });
    const context = {
        character: structuredClone(character), gameConfig: { missions: [offeredMission] },
        runCharacterMutation: async (_, action) => action(),
        applyMissionAcceptResponse(_, response) {
            context.character = applyMissionAcceptToCharacter(context.character, response);
            context.gameConfig.missions = context.gameConfig.missions.filter(entry => entry.id !== response.mission.id);
        },
        applyMissionListResponse(_, response) {
            context.character = applyMissionListToCharacter(context.character, response);
            context.gameConfig.missions = response.available;
        },
    };
    const react = {
        useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }]; },
        useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
        useEffect(effect) { if (!mounted) cleanups.push(effect()); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, {
            exports, AbortController, Error,
            require(name) {
                if (name === "react") return react;
                if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
                if (name.endsWith("useModal")) return { useModal: () => ({ showLoadingModal() {}, closeLoadingModal() {}, showErrorModal: error => errors.push(error) }) };
                if (name.endsWith("api/http")) return { http: {
                    get: async (url) => {
                        requests.push({ method: "GET", url });
                        getCount++;
                        if (getCount > 1 && failRefresh) throw Error("refresh failed");
                        return { data: { data: getCount === 1 ? {
                            available: [offeredMission, { ...mission, id: 2, owner: missionOwner === "herrero" ? "capitan" : "herrero" }], active: [], idMissionsDone: [9],
                        } : { available: [], active: [{ ...offeredMission, status: "in_progress", progress }], idMissionsDone: [9] } } };
                    },
                    post: async (url, body) => {
                        requests.push({ method: "POST", url, body });
                        await pending;
                        if (failAccept) throw Error("accept failed");
                        return { data: { data: { mission: { ...offeredMission, status: "in_progress", progress } } } };
                    },
                } };
                return load(path.resolve(path.dirname(filename), name + ".ts"));
            },
        });
        return exports;
    };
    const { useCharacterMissions } = load(path.join(directory, "useCharacterMissions.ts"));
    return {
        render() { stateIndex = 0; refIndex = 0; const value = useCharacterMissions(character.id, owner); mounted = true; return value; },
        unmount() { cleanups.forEach(cleanup => cleanup?.()); },
        requests, context, errors, resolveAccept, mission: offeredMission,
    };
};
const flush = () => new Promise(resolve => setImmediate(resolve));

for (const owner of ["herrero", "orfebre", "encantador"]) {
test(`filtra las misiones de ${owner} y permite aceptarlas con el mismo contrato HTTP`, async () => {
    const state = setup({ owner, missionOwner: owner });
    state.render(); await flush();
    const hook = state.render();
    assert.equal(hook.state.missions.length, 1);
    assert.equal(hook.state.missions[0].owner, owner);
    const accepting = hook.accept(state.mission);
    state.resolveAccept(); await accepting;
    assert.deepEqual(JSON.parse(JSON.stringify(state.requests[1])), { method: "POST", url: "character/character%2Fid/missions/accept", body: { missionId: 1 } });
    assert.equal(state.render().state.missions.length, 0);
    assert.equal(state.context.character.mission_option.missionsInProgress[0].attemptId, "attempt");
    assert.equal(state.errors.length, 0);
});
}

test("lista solo las disponibles del Capitán y acepta una vez con el contrato HTTP correcto", async () => {
    const state = setup(); state.render(); await flush();
    const hook = state.render();
    assert.equal(hook.state.missions.length, 1);
    const accepting = hook.accept(mission);
    await hook.accept(mission);
    assert.equal(state.requests.filter(request => request.method === "POST").length, 1);
    assert.equal(state.requests[1].url, "character/character%2Fid/missions/accept");
    assert.equal(JSON.stringify(state.requests[1].body), JSON.stringify({ missionId: 1 }));
    state.resolveAccept(); await accepting;
    assert.equal(state.render().state.missions.length, 0);
    assert.equal(state.context.gameConfig.missions.length, 0);
    assert.equal(state.context.character.mission_option.missionsInProgress[0].startedAt instanceof Date, true);
    assert.equal(state.context.character.yang, 10);
});

test("un fallo al aceptar conserva disponibles y progreso, y libera el botón", async () => {
    const state = setup({ failAccept: true }); state.render(); await flush();
    const accepting = state.render().accept(mission); state.resolveAccept(); await accepting;
    assert.equal(state.errors.length, 1);
    assert.equal(state.render().state.missions.length, 1);
    assert.equal(state.context.character.mission_option.missionsInProgress.length, 0);
    assert.equal(state.render().isClaiming, false);
});

test("si falla el refresco conserva la aceptación y permite reintentar la lista", async () => {
    const state = setup({ failRefresh: true }); state.render(); await flush();
    const accepting = state.render().accept(mission); state.resolveAccept(); await accepting;
    assert.equal(state.render().state.status, "error");
    assert.equal(state.context.character.mission_option.missionsInProgress.length, 1);
    assert.equal(state.context.gameConfig.missions.some(entry => entry.id === mission.id), false);
    assert.match(state.errors[0].message, /fue aceptada/);
});

test("salir del Capitán durante el POST mantiene la actualización del personaje y la disponibilidad", async () => {
    const state = setup(); state.render(); await flush();
    const accepting = state.render().accept(mission); state.unmount(); state.resolveAccept(); await accepting;
    assert.equal(state.context.character.mission_option.missionsInProgress[0].attemptId, "attempt");
    assert.equal(state.context.gameConfig.missions.length, 0);
});

test("reemplaza un intento sin duplicarlo y convierte fechas sin modificar la respuesta", () => {
    const existing = { ...character, mission_option: { ...character.mission_option, missionsInProgress: [progress] } };
    const response = { mission: { ...mission, progress: { ...progress, attemptId: "new", completedAt: "2026-12-16T12:05:00Z" } } };
    const before = structuredClone(response);
    const updated = applyMissionAcceptToCharacter(existing, response);
    assert.equal(updated.mission_option.missionsInProgress.length, 1);
    assert.equal(updated.mission_option.missionsInProgress[0].attemptId, "new");
    assert.equal(updated.mission_option.missionsInProgress[0].completedAt instanceof Date, true);
    assert.deepEqual(response, before);
    assert.equal(existing.mission_option.missionsInProgress[0].attemptId, "attempt");
});
