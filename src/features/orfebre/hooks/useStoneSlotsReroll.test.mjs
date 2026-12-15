import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ material = true, quantity = 2, slots = 0, stones = [], maxSlots = 3, fail = false } = {}) => {
    const states = [], refs = [], cleanups = [], cache = new Map(), requests = [], notices = [], errors = [], completed = [], loading = [];
    let stateIndex = 0, refIndex = 0, resolveRequest, now = 0;
    const timers = [];
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const equipment = { id: "equipment", type: "equip", slot: 2, maxSlots, piedras: stones, position: { row: 0, col: 0 } };
    const context = {
        character: { id: "character/id", yang: 100, inventario: [equipment,
            ...(material ? [{ id: "material-instance", type: "utility", idItem: 99, cantidad: quantity }] : []),
            { id: "other", type: "utility", idItem: 100, cantidad: 3 },
        ] },
        gameConfig: { orfebre: { actions: [{ event: "stone_slots_rerolled", item: { idItem: 99, name: "Material de ranuras" } }] } },
        runCharacterMutation: async (_, action) => action(),
        applyStoneSlotsResponse(id, response) {
            assert.equal(id, "character/id");
            context.character = load(path.resolve(directory, "../../characterSession/utils/apply-stone-slots-response.ts")).applyStoneSlotsResponseToCharacter(context.character, response);
        },
    };
    const react = {
        useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }]; },
        useCallback(fn) { return fn; },
        useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
        useEffect(fn) { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, { exports, structuredClone, performance: { now: () => now }, setTimeout: (callback,ms) => { timers.push({callback,ms}); return timers.length; }, clearTimeout() {}, require(name) {
            if (name === "react") return react;
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
            if (name.endsWith("useModal")) return { useModal: () => ({ showErrorModal: error => errors.push(error), showNotificationModal: notice => notices.push(notice), showLoadingModal: () => loading.push("open"), closeLoadingModal: () => loading.push("close") }) };
            if (name.endsWith("api/http")) return { http: { post: async (url, body) => { requests.push({ url, body }); if (fail) throw Error("HTTP error"); return { data: { data: await pending } }; } } };
            return load(path.resolve(path.dirname(filename), name + ".ts"));
        } });
        return exports;
    };
    const { useStoneSlotsReroll } = load(path.join(directory, "useStoneSlotsReroll.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useStoneSlotsReroll("character/id", response => completed.push(response)); };
    const response = { item: { ...equipment, slot: slots }, updatedItems: [quantity > 1 ? { id: "material-instance", cantidad: quantity - 1 } : { id: "material-instance" }], event: { type: "stone_slots_rerolled", equipmentItemId: equipment.id, previousSlots: 2, slots } };
    return { render, context, requests, notices, errors, completed, loading, response, timers, setTime: value => { now = value; }, resolve: () => resolveRequest(response), unmount: () => cleanups.forEach(fn => fn()) };
};

test("confirmar envía UUIDs y aplica equipo, ranuras y consumo del servidor, incluso cero ranuras", async () => {
    for (const [slots, quantity] of [[0, 1], [1, 2], [3, 2]]) {
        const state = setup({ slots, quantity }); state.render().select("equipment");
        assert.equal(state.requests.length, 0, "abrir el modal no envía la petición");
        const pending = state.render().confirm(); await state.render().confirm();
        assert.equal(state.requests.length, 1); assert.equal(state.render().selection, null);
        assert.equal(state.requests[0].url, "npc/orfebre/characters/character%2Fid/slots/reroll");
        assert.equal(JSON.stringify(state.requests[0].body), JSON.stringify({ equipmentItemId: "equipment", materialItemId: "material-instance" }));
        state.resolve(); await pending;
        assert.equal(state.context.character.inventario[0].slot, slots);
        assert.equal(state.context.character.inventario.find(item => item.id === "material-instance")?.cantidad, quantity > 1 ? quantity - 1 : undefined);
        assert.equal(state.context.character.inventario.find(item => item.id === "other").cantidad, 3);
        assert.equal(state.render().attempt.character.inventario[0].slot, 2, "mantiene el equipo anterior durante la animación");
        assert.equal(state.render().attempt.resultSlots, slots); assert.equal(state.render().isPending, true);
        assert.equal(state.completed.length, 0, "el comentario espera al final de la animación");
        state.render().finish(); state.render().finish();
        assert.equal(state.context.character.yang, 100); assert.equal(state.completed.length, 1);
        assert.deepEqual(state.loading, []); assert.equal(state.render().isPending, false);
    }
});

test("cancelar, faltar material, tener piedras o no admitir ranuras evita la petición", async () => {
    const cancel = setup(); cancel.render().select("equipment"); cancel.render().cancel(); await cancel.render().confirm();
    assert.equal(cancel.requests.length, 0);
    for (const options of [{ material: false }, { stones: [{ idItem: 0 }] }, { stones: [{ idItem: 5 }] }, { maxSlots: 0 }]) {
        const state = setup(options), before = structuredClone(state.context.character);
        state.render().select("equipment"); await state.render().confirm();
        assert.equal(state.requests.length, 0); assert.deepEqual(state.context.character, before);
        assert.equal(state.notices.length, 1); assert.equal(state.completed.length, 0);
    }
});

test("el error HTTP no consume ni comenta; salir igualmente aplica la respuesta recibida", async () => {
    const failure = setup({ fail: true }), before = structuredClone(failure.context.character);
    failure.render().select("equipment"); await failure.render().confirm();
    assert.deepEqual(failure.context.character, before); assert.equal(failure.completed.length, 0);
    assert.equal(failure.errors.length, 1); assert.deepEqual(failure.loading, []); assert.equal(failure.render().attempt, null);
    const state = setup({ slots: 3 }); state.render().select("equipment"); const pending = state.render().confirm();
    state.unmount(); state.resolve(); await pending;
    assert.equal(state.context.character.inventario[0].slot, 3); assert.equal(state.completed.length, 0);
});

test("si falla el canvas respeta la espera mínima y libera el intento sin bloquear la interfaz", async () => {
    const state = setup(); state.render().select("equipment"); const pending = state.render().confirm();
    state.render().onUnavailable(); state.resolve(); await pending;
    assert.equal(state.completed.length, 0); assert.equal(state.timers.length, 1);
    assert.ok(state.timers[0].ms >= 2500); state.timers[0].callback();
    assert.equal(state.completed.length, 1); assert.equal(state.render().attempt, null);
    const slow = setup(); slow.render().select("equipment"); const request = slow.render().confirm();
    slow.render().onUnavailable(); slow.setTime(10000); slow.resolve(); await request;
    assert.equal(slow.timers.length, 0); assert.equal(slow.completed.length, 1);
});
