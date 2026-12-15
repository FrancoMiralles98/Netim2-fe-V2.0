import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ material = true, random = true, reject = false, high = false } = {}) => {
    const states = [], refs = [], cache = new Map(), requests = [], errors = [], notices = [];
    let stateIndex = 0, refIndex = 0, resolveRequest;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const bonus = { bonusRef: "str", bonusValue: 1, category: { type: "generic", tier: 1 } };
    const item = { id: "weapon", type: "equip", sub_type_equip: "arma", lvReq: high ? 41 : 40, implicitBonus: [bonus], randomImplicitBonus: random ? [bonus] : [], explicitBonus: [], bonus6_7: [], rarity: "Comun" };
    const actions = { lowLevelMax: 40, changeRandomImplicit: { low: { idItem: 99, name: "Esencia menor" }, high: { idItem: 100, name: "Esencia mayor" } } };
    const context = { character: { id: "character/id", inventario: [item, ...(material ? [{ id: "material", type: "utility", idItem: high ? 100 : 99, cantidad: 1 }] : [])] }, gameConfig: { encantador: { actions } }, runCharacterMutation: async (_, action) => action(), applyEnchantResponse(id, response) {
        assert.equal(id, "character/id");
        context.character = load(path.resolve(directory, "../../characterSession/utils/apply-enchant-response.ts")).applyEnchantResponseToCharacter(context.character, response);
    } };
    const react = {
        useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }]; },
        useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
        useEffect(fn) { fn(); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, {
            exports, performance: { now: () => 0 }, setTimeout: callback => callback(),
            require(name) {
                if (name === "react") return react;
                if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
                if (name.endsWith("useModal")) return { useModal: () => ({ showErrorModal: error => errors.push(error), showNotificationModal: notice => notices.push(notice) }) };
                if (name.endsWith("api/http")) return { http: { post: async (url, body) => { requests.push({ url, body }); if (reject) throw Error("Error HTTP"); return { data: { data: await pending } }; } } };
                return load(path.resolve(path.dirname(filename), name + ".ts"));
            },
        });
        return exports;
    };
    const { useChangeEnchantBonus } = load(path.join(directory, "useChangeEnchantBonus.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useChangeEnchantBonus("character/id"); };
    const response = { operation: "change_random_implicit", outcome: "success", item: { ...item, rarity: "Raro", randomImplicitBonus: [{ ...bonus, bonusRef: "dex", bonusValue: 5 }] }, updatedItems: [{ id: "material" }] };
    return { render, resolveRequest: () => resolveRequest(response), context, requests, errors, notices, response };
};

test("envía UUID del equipo, bloquea duplicados y aplica equipo/materiales/rareza del backend", async () => {
    for (const high of [false, true]) {
        const state = setup({ high }), hook = state.render();
        const request = hook.changeBonus("weapon", "implicit");
        assert.equal(state.render().isPending, true);
        await hook.changeBonus("weapon", "implicit");
        assert.equal(state.requests.length, 1);
        assert.equal(state.requests[0].url, "npc/encantador/characters/character%2Fid/random-implicit/change");
        assert.equal(JSON.stringify(state.requests[0].body), JSON.stringify({ itemId: "weapon" }));
        state.resolveRequest(); assert.equal(await request, state.response);
        assert.equal(state.context.character.inventario.length, 1);
        assert.equal(state.context.character.inventario[0].randomImplicitBonus[0].bonusRef, "dex");
        assert.equal(state.context.character.inventario[0].implicitBonus[0].bonusRef, "str");
        assert.equal(state.context.character.inventario[0].rarity, "Raro");
        const after = state.render(); assert.equal(after.reveal.group, "implicit"); assert.equal(after.isPending, true);
        after.finishReveal(after.reveal.id); assert.equal(state.render().isPending, false);
    }
});

test("sin recursos o bonus aleatorios no envía peticiones ni cambia el equipo", async () => {
    for (const options of [{ material: false }, { random: false }]) {
        const state = setup(options), before = structuredClone(state.context.character);
        assert.equal(await state.render().changeBonus("weapon", "implicit"), undefined);
        assert.equal(state.requests.length, 0); assert.equal(state.notices.length, 1);
        assert.deepEqual(state.context.character, before); assert.equal(state.render().isPending, false);
    }
});

test("un error HTTP muestra aviso y no consume ni anima bonus", async () => {
    const state = setup({ reject: true }), before = structuredClone(state.context.character);
    await state.render().changeBonus("weapon", "implicit");
    assert.equal(state.errors.length, 1); assert.equal(state.render().reveal, null);
    assert.equal(state.render().isPending, false); assert.deepEqual(state.context.character, before);
});
