import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";
import { getSpecialityRefundPoints } from "./speciality-reset.ts";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ material = true, speciality = "Dragon", fail = false, quantity = 1 } = {}) => {
    const states = [], refs = [], cache = new Map(), requests = [], errors = [], loading = [];
    let stateIndex = 0, refIndex = 0, resolveRequest;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const context = {
        character: { id: "character/id", especialidad: speciality, puntos_habilidad: 3,
            hab: [{ id: 1, mastery: "N", lv: 4 }, { id: 2, mastery: "G", lv: 5 }],
            atributos: { INT: { lvPoints: 10, bonusPoints: 7 } }, stats: { hp: 100 }, inventario: [
                ...(material ? [{ id: "scroll", idItem: 10037, type: "utility", cantidad: quantity }] : []),
                { id: "other", idItem: 1, type: "utility", cantidad: 8 },
            ] },
        gameConfig: { capitan: { reset_especialidad: 10037 } },
        runCharacterMutation: async (_, action) => action(),
        applySpecialityResetResponse(id, response) {
            assert.equal(id, context.character.id);
            context.character = load(path.resolve(directory, "../characterSession/utils/apply-speciality-reset-response.ts")).applySpecialityResetResponseToCharacter(context.character, response);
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
    const { useSpecialityReset } = load(path.join(directory, "useSpecialityReset.ts"));
    const render = () => { stateIndex = 0; refIndex = 0; return useSpecialityReset("character/id"); };
    const response = { speciality: null, skills: [], refundedPoints: 21, puntos_habilidad: 24,
        attributes: { INT: { lvPoints: 10, bonusPoints: 2 } }, stats: { hp: 120 },
        updatedItems: [quantity > 1 ? { id: "scroll", cantidad: quantity - 1 } : { id: "scroll" }],
    };
    return { context, render, requests, errors, loading, response, resolve: () => resolveRequest(response) };
};

test("confirmar restablece especialidad y habilidades con la respuesta del servidor y consume solo el material requerido", async () => {
    for (const quantity of [1, 2]) {
        const s = setup({ quantity }), before = structuredClone(s.context.character);
        s.render().select(); assert.equal(s.requests.length, 0);
        const pending = s.render().confirm(); await s.render().confirm();
        assert.equal(s.render().isPending, true); assert.equal(s.requests.length, 1);
        assert.equal(s.requests[0].url, "character/character%2Fid/skills/reset-speciality");
        assert.equal(JSON.stringify(s.requests[0].body), "{}");
        assert.deepEqual(s.context.character, before);
        s.resolve(); await pending;
        assert.equal(Object.hasOwn(s.context.character, "especialidad"), false);
        assert.equal(s.context.character.hab.length, 0);
        assert.equal(s.context.character.puntos_habilidad, 24);
        assert.equal(s.context.character.stats.hp, 120);
        assert.equal(s.context.character.atributos.INT.bonusPoints, 2);
        assert.equal(s.context.character.inventario.find(item => item.id === "scroll")?.cantidad, quantity > 1 ? quantity - 1 : undefined);
        assert.equal(s.context.character.inventario.find(item => item.id === "other").cantidad, 8);
        assert.equal(before.especialidad, "Dragon", "el snapshot anterior no se muta");
        assert.equal(before.hab.length, 2);
        assert.equal(s.render().isPending, false); assert.deepEqual(s.loading, ["open", "close"]);
    }
});

test("cancelar, faltar material o perder la especialidad antes de confirmar evita el HTTP", async () => {
    const cancel = setup(); cancel.render().select(); cancel.render().cancel(); await cancel.render().confirm();
    assert.equal(cancel.requests.length, 0);
    const missing = setup({ material: false }); missing.render().select(); await missing.render().confirm();
    assert.equal(missing.requests.length, 0); assert.equal(missing.errors.length, 1);
    const stale = setup(); stale.render().select(); delete stale.context.character.especialidad;
    await stale.render().confirm(); assert.equal(stale.requests.length, 0); assert.equal(stale.errors.length, 1);
    const empty = setup({ speciality: null }); empty.render().select();
    assert.equal(empty.render().isConfirming, false);
});

test("un error HTTP no consume el pergamino ni modifica la especialidad y libera la carga", async () => {
    const s = setup({ fail: true }), before = structuredClone(s.context.character);
    s.render().select(); await s.render().confirm();
    assert.deepEqual(s.context.character, before);
    assert.equal(s.errors.length, 1); assert.equal(s.render().isPending, false);
    assert.deepEqual(s.loading, ["open", "close"]);
});

test("la devolución incluye niveles N y 17 puntos por M/G/P, sin contar sus subniveles como puntos", () => {
    assert.equal(getSpecialityRefundPoints([]), 0);
    assert.equal(getSpecialityRefundPoints([{ mastery: "N", lv: 0 }]), 0);
    assert.equal(getSpecialityRefundPoints([{ mastery: "N", lv: 16 }, { mastery: "M", lv: 10 }, { mastery: "G", lv: 8 }, { mastery: "P", lv: 1 }]), 67);
});
