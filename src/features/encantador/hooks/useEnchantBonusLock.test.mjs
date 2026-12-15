import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ blocked = false, material = true, fail = false } = {}) => {
    const states = [], refs = [], cleanups = [], requests = [], notices = [], errors = [], cache = new Map();
    let stateIndex = 0, refIndex = 0, resolveRequest;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const item = { id: "equipment", type: "equip", explicitBonus: [
        { bonusRef: "media", blocked, bonusValue: 20 }, { bonusRef: "habilidad", blocked, bonusValue: -10 },
    ] };
    const context = {
        character: { id: "character/id", yang: 99, inventario: [item,
            ...(material ? [{ id: "material", idItem: blocked ? 101 : 100, type: "utility", cantidad: 1 }] : []),
            { id: "unrelated", type: "utility", idItem: 500, cantidad: 5 },
        ] },
        gameConfig: { encantador: { max_locked_explicit_bonuses: 2, actions: { lockBonus: { idItem: 100, name: "Unión" }, unlockBonus: { idItem: 101, name: "Separación" } } } },
        runCharacterMutation: async (_, action) => action(),
        applyEnchantResponse(id, response) {
            assert.equal(id, "character/id");
            context.character = load(path.resolve(directory, "../../characterSession/utils/apply-enchant-response.ts")).applyEnchantResponseToCharacter(context.character, response);
        },
    };
    const react = {
        useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = value; }]; },
        useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
        useEffect(fn) { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, { exports, require(name) {
            if (name === "react") return react;
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
            if (name.endsWith("useModal")) return { useModal: () => ({ showErrorModal: error => errors.push(error), showNotificationModal: notice => notices.push(notice) }) };
            if (name.endsWith("api/http")) return { http: { post: async (url, body) => {
                requests.push({ url, body }); if (fail) throw Error("HTTP error"); return { data: { data: await pending } };
            } } };
            return load(path.resolve(path.dirname(filename), name + ".ts"));
        } });
        return exports;
    };
    const { useEnchantBonusLock } = load(path.join(directory, "useEnchantBonusLock.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useEnchantBonusLock("character/id"); };
    const response = { operation: blocked ? "unlock_bonus" : "lock_bonus", outcome: "success",
        item: { ...item, explicitBonus: item.explicitBonus.map(bonus => ({ ...bonus, blocked: !blocked })) }, updatedItems: [{ id: "material" }],
    };
    return { render, context, requests, errors, notices, response, resolve: () => resolveRequest(response), unmount: () => cleanups.forEach(fn => fn()) };
};

test("bloquea y desbloquea usando las rutas, UUID y bonusRef; aplica el par y el consumo del servidor", async () => {
    for (const blocked of [false, true]) {
        const state = setup({ blocked }), hook = state.render(), mode = blocked ? "unlock" : "lock";
        const pending = hook.setBonusLock("equipment", "media", mode);
        await hook.setBonusLock("equipment", "media", mode);
        assert.equal(state.requests.length, 1, "evita peticiones duplicadas");
        assert.equal(state.render().isPending, true);
        assert.equal(state.requests[0].url, `npc/encantador/characters/character%2Fid/explicit/${mode}`);
        assert.equal(JSON.stringify(state.requests[0].body), JSON.stringify({ itemId: "equipment", bonusRef: "media" }));
        state.resolve(); assert.equal(await pending, state.response);
        assert.equal(state.context.character.inventario[0].explicitBonus.every(bonus => bonus.blocked === !blocked), true);
        assert.equal(state.context.character.inventario.some(item => item.id === "material"), false);
        assert.equal(state.context.character.inventario.find(item => item.id === "unrelated").cantidad, 5);
        assert.equal(state.context.character.yang, 99); assert.equal(state.render().isPending, false);
    }
});

test("sin material o ante un estado inválido no envía HTTP ni consume recursos", async () => {
    for (const [options, bonusRef, mode] of [[{ material: false }, "media", "lock"], [{ blocked: true }, "media", "lock"], [{}, "media", "unlock"], [{}, "STR", "lock"]]) {
        const state = setup(options), before = structuredClone(state.context.character);
        await state.render().setBonusLock("equipment", bonusRef, mode);
        assert.equal(state.requests.length, 0); assert.deepEqual(state.context.character, before);
        assert.equal(state.errors.length + state.notices.length, 1); assert.equal(state.render().isPending, false);
    }
});

test("un error HTTP conserva el inventario y libera la acción", async () => {
    const state = setup({ fail: true }), before = structuredClone(state.context.character);
    await state.render().setBonusLock("equipment", "media", "lock");
    assert.deepEqual(state.context.character, before); assert.equal(state.errors.length, 1); assert.equal(state.render().isPending, false);
});

test("al salir, aplica igualmente la respuesta al personaje sin emitir comentarios", async () => {
    const state = setup(), pending = state.render().setBonusLock("equipment", "media", "lock");
    state.unmount(); state.resolve(); assert.equal(await pending, undefined);
    assert.equal(state.context.character.inventario[0].explicitBonus[0].blocked, true);
});

test("al alcanzar el máximo no envía HTTP ni consume materiales", async () => {
    const state = setup();
    state.context.gameConfig.encantador.max_locked_explicit_bonuses = 1;
    state.context.character.inventario[0].explicitBonus.push({ bonusRef: "orcos", blocked: true, bonusValue: 5 });
    const before = structuredClone(state.context.character);
    await state.render().setBonusLock("equipment", "media", "lock");
    assert.equal(state.requests.length, 0); assert.equal(state.notices.length, 1);
    assert.deepEqual(state.context.character, before); assert.equal(state.render().isPending, false);
});

test("media/habilidad cuentan juntas y el límite no impide desbloquear", async () => {
    const state = setup({ blocked: true });
    state.context.character.inventario[0].explicitBonus.push({ bonusRef: "orcos", blocked: false, bonusValue: 5 });
    state.context.character.inventario.push({ id: "lock-material", idItem: 100, type: "utility", cantidad: 1 });
    const pending = state.render().setBonusLock("equipment", "orcos", "lock");
    assert.equal(state.requests.length, 1, "el par ocupa solo uno de los dos bloqueos permitidos");
    state.resolve(); await pending;
    const unlock = setup({ blocked: true });
    unlock.context.gameConfig.encantador.max_locked_explicit_bonuses = 0;
    const release = unlock.render().setBonusLock("equipment", "media", "unlock");
    assert.equal(unlock.requests.length, 1); unlock.resolve(); await release;
});
