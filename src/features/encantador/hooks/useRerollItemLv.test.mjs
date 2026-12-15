import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ material = true, reject = false, nextLevel = 80, quantity = 2, holdAnimation = false } = {}) => {
    const states = [], refs = [], cleanups = [], cache = new Map(), requests = [], notices = [], errors = [], animationTimers = [];
    let stateIndex = 0, refIndex = 0, resolveRequest, now = 0;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const item = { id: "weapon", type: "equip", itemLv: 50, rarity: "Comun", explicitBonus: [{ bonusRef: "hp", bonusValue: 10 }] };
    const context = {
        character: { id: "character/id", yang: 300, inventario: [item, ...(material ? [{ id: "material-instance", type: "utility", idItem: 99, cantidad: quantity }] : []), { id: "other", type: "utility", idItem: 100, cantidad: 5 }] },
        gameConfig: { encantador: { actions: { rerollItemLv: { idItem: 99, name: "Material ItemLv" } } } },
        runCharacterMutation: async (_, action) => action(),
        applyEnchantResponse(id, response) {
            assert.equal(id, "character/id");
            context.character = load(path.resolve(directory, "../../characterSession/utils/apply-enchant-response.ts")).applyEnchantResponseToCharacter(context.character, response);
        },
    };
    const react = {
        useState(initial) { const index = stateIndex++; if (!(index in states)) states[index] = initial; return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }]; },
        useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
        useEffect(fn) { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, {
            exports, performance: { now: () => now }, setTimeout: (callback, ms) => { if (holdAnimation) animationTimers.push({ callback, ms }); else callback(); },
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
    const { useRerollItemLv } = load(path.join(directory, "useRerollItemLv.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useRerollItemLv("character/id"); };
    const response = { operation: "reroll_itemlv", outcome: "success", previousItemLv: 50, item: { ...item, itemLv: nextLevel, rarity: "Raro", explicitBonus: [{ bonusRef: "hp", bonusValue: 16 }] }, updatedItems: [quantity > 1 ? { id: "material-instance", cantidad: quantity - 1 } : { id: "material-instance" }] };
    return { render, context, requests, notices, errors, response, animationTimers, setTime: value => { now = value; }, resolveRequest: () => resolveRequest(response), unmount: () => cleanups.forEach(cleanup => cleanup()) };
};

test("usa IDs de instancia, bloquea duplicados y aplica el nivel y consumo autoritativos", async () => {
    for (const [nextLevel, quantity] of [[80, 2], [20, 1], [50, 2]]) {
        const state = setup({ nextLevel, quantity }), hook = state.render();
        const before = structuredClone(state.context.character);
        const request = hook.rerollItemLv("weapon");
        await hook.rerollItemLv("weapon"); assert.equal(state.requests.length, 1);
        assert.equal(state.render().isPending, true); assert.deepEqual(state.context.character, before);
        assert.equal(state.requests[0].url, "npc/encantador/characters/character%2Fid/itemlv/reroll");
        assert.equal(JSON.stringify(state.requests[0].body), JSON.stringify({ itemId: "weapon", materialItemId: "material-instance" }));
        state.resolveRequest(); assert.equal(await request, state.response);
        const inventory = state.context.character.inventario;
        assert.equal(inventory[0].itemLv, nextLevel); assert.equal(inventory[0].explicitBonus[0].bonusValue, 16);
        assert.equal(inventory[0].rarity, "Raro"); assert.equal(state.context.character.yang, 300);
        assert.equal(inventory.find(entry => entry.id === "material-instance")?.cantidad, quantity > 1 ? quantity - 1 : undefined);
        assert.equal(inventory.find(entry => entry.id === "other").cantidad, 5);
        assert.equal(state.render().isPending, false);
    }
});

test("sin material no hay petición ni consumo", async () => {
    const state = setup({ material: false }), before = structuredClone(state.context.character);
    assert.equal(await state.render().rerollItemLv("weapon"), undefined);
    assert.equal(state.requests.length, 0); assert.equal(state.notices.length, 1);
    assert.deepEqual(state.context.character, before); assert.equal(state.render().isPending, false);
});

test("equipo ausente y errores HTTP liberan el bloqueo sin modificar el personaje", async () => {
    for (const [options, itemId] of [[{}, "missing"], [{ reject: true }, "weapon"]]) {
        const state = setup(options), before = structuredClone(state.context.character);
        assert.equal(await state.render().rerollItemLv(itemId), undefined);
        assert.equal(state.errors.length, 1); assert.equal(state.render().isPending, false);
        assert.deepEqual(state.context.character, before);
    }
});

test("si se abandona la vista, la respuesta igualmente actualiza la sesión", async () => {
    const state = setup(), request = state.render().rerollItemLv("weapon");
    state.unmount(); state.resolveRequest();
    assert.equal(await request, undefined);
    assert.equal(state.context.character.inventario[0].itemLv, 80);
});

test("una respuesta rápida mantiene el número girando hasta completar 2,5 segundos", async () => {
    const state = setup({ holdAnimation: true }), request = state.render().rerollItemLv("weapon");
    assert.equal(state.animationTimers.length, 0, "nunca revelar antes de la respuesta");
    state.setTime(200); state.resolveRequest();
    for (let index = 0; index < 20; index++) await Promise.resolve();
    assert.equal(state.context.character.inventario[0].itemLv, 80, "la sesión aplica el resultado confirmado sin esperar");
    assert.equal(state.render().isPending, true, "la vista mantiene la animación y el bloqueo");
    assert.equal(state.render().revealId, 0, "no dispara destellos antes de revelar el resultado");
    assert.equal(state.animationTimers.length, 1); assert.equal(state.animationTimers[0].ms, 2300);
    state.setTime(2500); state.animationTimers[0].callback(); await request;
    assert.equal(state.render().isPending, false);
    assert.equal(state.render().revealId, 1, "dispara el estallido al revelar el resultado confirmado");
});

test("una respuesta lenta no añade otra espera; un error termina sin animar un resultado falso", async () => {
    const slow = setup({ holdAnimation: true }), request = slow.render().rerollItemLv("weapon");
    slow.setTime(4000); slow.resolveRequest(); await request;
    assert.equal(slow.animationTimers.length, 0); assert.equal(slow.render().isPending, false);
    const failure = setup({ holdAnimation: true, reject: true }); await failure.render().rerollItemLv("weapon");
    assert.equal(failure.animationTimers.length, 0); assert.equal(failure.errors.length, 1);
    assert.equal(failure.context.character.inventario[0].itemLv, 50);
    assert.equal(failure.render().revealId, 0, "un error no dispara un estallido de éxito");
});
