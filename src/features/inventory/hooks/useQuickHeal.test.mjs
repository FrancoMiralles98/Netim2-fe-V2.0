import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { getResourcesWithoutPotions } from "../potion-restoration.ts";
import { applyPotionUseResponseToCharacter } from "../../characterSession/utils/apply-potion-use-response.ts";

const potion = resource => ({ id: resource, type: "utility", type_utility: "poción", potionType: "normal", cantidad: 3,
    effect: [{ resource, amount: 30 }] });

const setup = (inventory, response) => {
    const requests = [], confirmations = [], notifications = [], errors = [], refs = [], states = [];
    let refIndex = 0, stateIndex = 0;
    const context = {
        character: { id: "character", inventario: inventory, stats: { general: { hp: { actual: 50, max: 100 }, mana: { actual: 10, max: 50 } } } },
        runCharacterMutation: async (_id, action) => action(),
        applyPotionUseResponse: (id, data) => {
            assert.equal(id, "character");
            context.character = applyPotionUseResponseToCharacter(context.character, data);
        },
    };
    const modal = {
        showActionModal: config => confirmations.push(config),
        showNotificationModal: config => notifications.push(config),
        showErrorModal: error => errors.push(error),
        closeModal() {}, showLoadingModal() {}, closeLoadingModal() {},
    };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./useQuickHeal.ts", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, {
        exports,
        require(name) {
            if (name === "react") return {
                useRef(initial) { const index = refIndex++; return refs[index] ?? (refs[index] = { current: initial }); },
                useState(initial) {
                    const index = stateIndex++;
                    if (!(index in states)) states[index] = initial;
                    return [states[index], value => { states[index] = value; }];
                },
                useEffect: effect => effect(),
            };
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
            if (name.endsWith("useModal")) return { useModal: () => modal };
            if (name.endsWith("potion-restoration")) return { getResourcesWithoutPotions };
            if (name.endsWith("potion.services")) return { quickHealRequest: async (id, body) => {
                requests.push(JSON.parse(JSON.stringify({ id, body })));
                return response;
            } };
            throw Error(`Unexpected import: ${name}`);
        },
    });
    return {
        context, requests, confirmations, notifications, errors,
        render() { refIndex = 0; stateIndex = 0; return exports.useQuickHeal(); },
    };
};
const flush = () => new Promise(resolve => setImmediate(resolve));

for (const resource of ["hp", "mana"]) {
    test(`recupera solo ${resource} cuando faltan ambos recursos y solo hay pociones de ese tipo`, async () => {
        const response = { hp: resource === "hp" ? 100 : 50, mana: resource === "mana" ? 50 : 10,
            updatedItems: [{ id: resource, cantidad: 1 }], updatedPotions: [] };
        const state = setup([potion(resource)], response);
        state.render().confirmQuickHeal();
        assert.equal(state.confirmations.length, 1);
        state.confirmations[0].onAccept(); await flush();
        assert.deepEqual(state.requests, [{ id: "character", body: { resources: [resource] } }]);
        assert.equal(state.context.character.stats.general.hp.actual, response.hp);
        assert.equal(state.context.character.stats.general.mana.actual, response.mana);
        assert.equal(state.context.character.inventario[0].cantidad, 1);
        assert.equal(state.notifications.length, 0);
        assert.equal(state.errors.length, 0);
        assert.equal(state.render().isPending, false);
    });
}

test("solicita ambos recursos cuando hay pociones de ambos tipos", async () => {
    const state = setup([potion("hp"), potion("mana")], {
        hp: 100, mana: 50, updatedItems: [{ id: "hp", cantidad: 1 }, { id: "mana", cantidad: 1 }], updatedPotions: [],
    });
    state.render().confirmQuickHeal();
    state.confirmations[0].onAccept(); await flush();
    assert.deepEqual(state.requests[0].body, { resources: ["hp", "mana"] });
    assert.deepEqual(state.context.character.inventario.map(item => item.cantidad), [1, 1]);
});

test("avisa sin confirmar ni enviar HTTP cuando no hay pociones o solo hay reservas agotadas", () => {
    for (const inventory of [[], [{ ...potion("hp"), potionType: "reserve", resource: ["hp"], reserve: { actual: 0, max: 100 } }]]) {
        const state = setup(inventory);
        state.render().confirmQuickHeal();
        assert.equal(state.notifications.length, 1);
        assert.equal(state.confirmations.length, 0);
        assert.equal(state.requests.length, 0);
    }
});

test("avisa cuando ambos recursos están al máximo o las pociones disponibles no pueden recuperar el recurso faltante", () => {
    const state = setup([potion("hp")]);
    state.context.character.stats.general.hp.actual = 100;
    state.render().confirmQuickHeal();
    assert.match(state.notifications[0].title, /No tienes pociones disponibles/);
    state.context.character.stats.general.mana.actual = 50;
    state.render().confirmQuickHeal();
    assert.match(state.notifications[1].title, /ya están al máximo/);
    assert.equal(state.confirmations.length, 0);
    assert.equal(state.requests.length, 0);
});

test("revalida las pociones al confirmar para no usar un inventario desactualizado", async () => {
    const state = setup([potion("hp")]);
    state.render().confirmQuickHeal();
    state.context.character = { ...state.context.character, inventario: [] };
    state.render();
    state.confirmations[0].onAccept(); await flush();
    assert.equal(state.requests.length, 0);
    assert.equal(state.notifications.length, 1);
    assert.equal(state.render().isPending, false);
});
