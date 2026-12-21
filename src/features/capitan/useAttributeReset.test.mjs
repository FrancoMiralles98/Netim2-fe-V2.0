import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";
import { getAttributeRefundPoints } from "./attribute-reset.ts";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ material = true, fail = false } = {}) => {
    const states = [], refs = [], cache = new Map(), requests = [], errors = [], loading = [];
    let stateIndex = 0, refIndex = 0, resolveRequest;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const context = {
        character: { id: "character/id", raza: "chaman", puntos_atributos: 2, atributos: {
            VIT: { lvPoints: 3, bonusPoints: 5 }, STR: { lvPoints: 3, bonusPoints: 0 },
            INT: { lvPoints: 10, bonusPoints: 7 }, DEX: { lvPoints: 4, bonusPoints: 0 },
        }, stats: { hp: 100 }, inventario: [
            ...(material ? [{ id: "scroll", idItem: 10035, type: "utility", cantidad: 1 }] : []),
            { id: "other", idItem: 1, type: "utility", cantidad: 8 },
        ] },
        gameConfig: { capitan: { reset_atributos: { INT: 10035, VIT: 10033, STR: 10034, DEX: 10036 } } },
        runCharacterMutation: async (_, action) => action(),
        applyAttributeResetResponse(id, response) {
            assert.equal(id, context.character.id);
            context.character = load(path.resolve(directory, "../characterSession/utils/apply-attribute-reset-response.ts")).applyAttributeResetResponseToCharacter(context.character, response);
        },
    };
    const react = {
        useState(initial) { const i = stateIndex++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; },
        useRef(initial) { const i = refIndex++; return refs[i] ?? (refs[i] = { current: initial }); },
        useEffect(fn) { fn(); },
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, { exports, require(name) {
            if (name === "react") return react;
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
            if (name.endsWith("useModal")) return { useModal: () => ({ showErrorModal: error => errors.push(error), showNotificationModal: error => errors.push(error), showLoadingModal: () => loading.push("open"), closeLoadingModal: () => loading.push("close") }) };
            if (name.endsWith("api/http")) return { http: { post: async (url, body) => { requests.push({ url, body }); if (fail) throw Error("HTTP error"); return { data: { data: await pending } }; } } };
            return load(path.resolve(path.dirname(filename), name + ".ts"));
        } });
        return exports;
    };
    const { useAttributeReset } = load(path.join(directory, "useAttributeReset.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useAttributeReset("character/id"); };
    const response = { attribute: "INT", refundedPoints: 4, puntos_atributos: 6,
        attributes: { ...context.character.atributos, INT: { lvPoints: 6, bonusPoints: 7 } },
        stats: { hp: 120 }, updatedItems: [{ id: "scroll" }],
    };
    return { context, render, requests, errors, loading, response, resolve: () => resolveRequest(response) };
};

test("confirmar usa el contrato HTTP y sincroniza puntos, atributos, estadísticas y consumo sin duplicar solicitudes", async () => {
    const s = setup(), before = structuredClone(s.context.character);
    s.render().select("INT");
    assert.equal(s.requests.length, 0);
    const pending = s.render().confirm();
    await s.render().confirm();
    assert.equal(s.render().isPending, true);
    assert.equal(s.requests.length, 1);
    assert.equal(s.requests[0].url, "character/character%2Fid/attributes/reset");
    assert.equal(JSON.stringify(s.requests[0].body), JSON.stringify({ attribute: "INT" }));
    assert.deepEqual(s.context.character, before, "no modifica ni consume antes de la respuesta");
    s.resolve(); await pending;
    assert.equal(s.context.character.puntos_atributos, 6);
    assert.equal(s.context.character.atributos.INT.lvPoints, 6);
    assert.equal(s.context.character.atributos.INT.bonusPoints, 7);
    assert.equal(s.context.character.stats.hp, 120);
    assert.equal(s.context.character.inventario.some(item => item.id === "scroll"), false);
    assert.equal(s.context.character.inventario[0].cantidad, 8);
    assert.equal(s.render().isPending, false);
    assert.deepEqual(s.loading, ["open", "close"]);
});

test("cancelar, no tener puntos invertidos o perder el material evita la petición", async () => {
    const cancel = setup(); cancel.render().select("INT"); cancel.render().cancel(); await cancel.render().confirm();
    assert.equal(cancel.requests.length, 0);
    for (const [s, attribute] of [[setup({ material: false }), "INT"], [setup(), "VIT"]]) {
        const before = structuredClone(s.context.character);
        s.render().select(attribute); await s.render().confirm();
        assert.equal(s.requests.length, 0); assert.equal(s.errors.length, 1);
        assert.deepEqual(s.context.character, before);
        assert.equal(s.render().isPending, false);
    }
});

test("un error HTTP conserva el personaje y libera la carga para volver a intentar", async () => {
    const s = setup({ fail: true }), before = structuredClone(s.context.character);
    s.render().select("INT"); await s.render().confirm();
    assert.deepEqual(s.context.character, before);
    assert.equal(s.errors.length, 1); assert.equal(s.render().isPending, false);
    assert.deepEqual(s.loading, ["open", "close"]);
});

test("la devolución excluye la base racial y todos los puntos de bonificaciones", () => {
    const bases = { guerrero: [5, 6, 2, 3], ninja: [3, 4, 3, 6], sura: [3, 5, 5, 3], chaman: [3, 3, 6, 4] };
    for (const [raza, values] of Object.entries(bases)) {
        for (const [index, attribute] of ["VIT", "STR", "INT", "DEX"].entries()) {
            assert.equal(getAttributeRefundPoints({ raza, atributos: { [attribute]: { lvPoints: values[index] + 9, bonusPoints: 50 } } }, attribute), 9);
            assert.equal(getAttributeRefundPoints({ raza, atributos: { [attribute]: { lvPoints: values[index], bonusPoints: 50 } } }, attribute), 0);
        }
    }
});
