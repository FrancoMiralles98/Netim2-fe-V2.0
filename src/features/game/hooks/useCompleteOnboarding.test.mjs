import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";
import { applyOnboardingToCharacter } from "../../characterSession/utils/apply-onboarding-response.ts";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = ({ beginning = true, fail = false, response = { beginning: false } } = {}) => {
    const states = [], refs = [], requests = [], cache = new Map(), cleanups = [];
    let stateIndex = 0, refIndex = 0, mounted = false, resolveRequest;
    const pending = new Promise(resolve => { resolveRequest = resolve; });
    const context = {
        character: { id: "character/id", beginning, yang: 100 },
        runCharacterMutation: async (_, action) => action(),
        applyOnboardingResponse(id, result) {
            context.character = applyOnboardingToCharacter(context.character, id, result);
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
            exports,
            require(name) {
                if (name === "react") return react;
                if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => context };
                if (name.endsWith("api/http")) return { http: { post: async (url, body) => {
                    requests.push({ url, body });
                    await pending;
                    if (fail) throw Error("HTTP failed");
                    return { data: { data: response } };
                } } };
                return load(path.resolve(path.dirname(filename), name + ".ts"));
            },
        });
        return exports;
    };
    const { useCompleteOnboarding } = load(path.join(directory, "useCompleteOnboarding.ts"));
    return {
        render() { stateIndex = 0; refIndex = 0; const hook = useCompleteOnboarding(context.character); mounted = true; return hook; },
        unmount() { cleanups.forEach(cleanup => cleanup?.()); },
        requests, context, resolveRequest,
    };
};

test("Aceptar envía un único POST y cambia beginning solo después de la confirmación", async () => {
    const state = setup(), hook = state.render();
    const completing = hook.complete();
    await hook.complete();
    assert.equal(state.requests.length, 1);
    assert.equal(state.requests[0].url, "character/character%2Fid/onboarding/complete");
    assert.equal(state.requests[0].body, undefined);
    assert.equal(state.context.character.beginning, true);
    assert.equal(state.render().isPending, true);
    state.resolveRequest(); await completing;
    assert.equal(state.context.character.beginning, false);
    assert.equal(state.context.character.yang, 100);
    assert.equal(state.render().isPending, false);
    await state.render().complete();
    assert.equal(state.requests.length, 1);
});

test("un error conserva la bienvenida y permite volver a aceptar", async () => {
    const state = setup({ fail: true });
    const completing = state.render().complete(); state.resolveRequest(); await completing;
    assert.equal(state.context.character.beginning, true);
    assert.match(state.render().error, /Volvé a intentarlo/);
    assert.equal(state.render().isPending, false);
    await state.render().complete();
    assert.equal(state.requests.length, 2);
});

test("respeta el valor del backend si beginning todavía es true", async () => {
    const state = setup({ response: { beginning: true } });
    const completing = state.render().complete(); state.resolveRequest(); await completing;
    assert.equal(state.context.character.beginning, true);
    assert.match(state.render().error, /Volvé a intentarlo/);
});

test("no envía peticiones si la bienvenida ya se completó", async () => {
    const state = setup({ beginning: false });
    await state.render().complete();
    assert.equal(state.requests.length, 0);
});

test("la respuesta tardía no modifica otro personaje ni una sesión cerrada", async () => {
    const state = setup();
    const completing = state.render().complete();
    state.unmount();
    const other = { id: "other-character", beginning: true, yang: 200 };
    state.context.character = other;
    state.resolveRequest(); await completing;
    assert.equal(state.context.character, other);
    assert.equal(applyOnboardingToCharacter(null, "character/id", { beginning: false }), null);
});
