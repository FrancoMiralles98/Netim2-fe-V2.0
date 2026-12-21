import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const setup = () => {
    const states = [], refs = [], cache = new Map();
    let stateIndex = 0, refIndex = 0;
    states[0] = { id: "character", yang: 100, inventario: [], hab: [{ id: 1 }], buffos: [], equipo_1: [],
        stats: { general: { va: 0, hp: { actual: 10, max: 100 }, mana: { actual: 5, max: 50 } } },
        atributos: {}, mission_option: { idMissionsDone: [], missionsInProgress: [] } };
    const initial = structuredClone(states[0]);
    const react = {
        useState(value) { const i = stateIndex++; if (!(i in states)) states[i] = value; return [states[i], next => { states[i] = typeof next === "function" ? next(states[i]) : next; }]; },
        useRef(value) { const i = refIndex++; return refs[i] ?? (refs[i] = { current: value }); },
        useCallback: fn => fn, useEffect() {},
    };
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            fileName: filename,
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
        }).outputText, { exports, Date, require(name) {
            if (name === "react") return react;
            if (name === "react/jsx-runtime") return { jsx: (type, props) => ({ type, props }) };
            if (name === "react-router") return { useNavigate: () => () => {} };
            if (name.endsWith("character-session.context")) return { CharacterSessionContext: { Provider: "Provider" } };
            if (name.endsWith("use-game-socket")) return { useGameSocket: () => ({ disconnect() {}, isConnected: true, isReady: true }) };
            if (name.endsWith("useModal")) return { useModal: () => ({}) };
            if (name.endsWith("character-session.services") || name.endsWith("buff.services")) return {};
            return load(path.resolve(path.dirname(filename), /\.[cm]?[jt]sx?$/.test(name) ? name : `${name}.ts`));
        } });
        return exports;
    };
    const { CharacterSessionProvider } = load(path.join(directory, "CharacterSessionProvider.tsx"));
    const render = () => { stateIndex = 0; refIndex = 0; return CharacterSessionProvider({ children: null }).props.value; };
    const missionUpdates = { changes: { yang: 500, inventario: [{ id: "reward", type: "utility", cantidad: 3 }], puntos_habilidad: 7,
        stats: { ...initial.stats, reward: true }, atributos: { VIT: { lvPoints: 6, bonusPoints: 0 } } },
        idMissionsDone: [2], missionsInProgress: [{ missionId: 1, attemptId: "attempt", startedAt: "2026-12-19T12:00:00Z", objectivesProgress: [], rewardDelivery: { rewardedStepIds: [1] } }] };
    return { render, missionUpdates, initial };
};

test("el contexto aplica el snapshot de misión después de cada acción de juego que puede entregar recompensas", () => {
    const cases = [
        ["applyShopPurchaseResponse", { yang: 20, newItems: [], updatedItems: [] }],
        ["applyEnchantResponse", { item: { id: "equipment" }, updatedItems: [] }],
        ["applyForgeUpgradeResponse", { yang: 20, item: null, updatedItems: [] }],
        ["applyStoneInsertionResponse", { item: { id: "equipment" }, updatedItems: [] }],
        ["applyStoneExtractionResponse", { item: { id: "equipment" }, newItems: [], updatedItems: [] }],
        ["applyAttributeIncreaseResponse", { stats: {}, attributes: {}, puntos_atributos: 1 }],
        ["applySkillUpgradeResponse", { skill: { id: 1, lv: 2 }, puntos_habilidad: 0, updatedItems: [] }],
        ["applySpecialitySelectionResponse", { speciality: "Corporal", skills: [], stats: {}, attributes: {} }],
        ["applyEquipmentResponse", { equipmentSlot: 1, equippedItem: { id: "sword", sub_type_equip: "arma" }, newItems: [], stats: {}, attributes: {} }],
        ["applyPotionUseResponse", { hp: 20, mana: 10, updatedItems: [] }],
        ["applyChestResponse", { yang: 20, newItems: [], updatedItems: [] }],
        ["applyHistoryRewardsClaimResponse", { historialId: "history", claimedRewardIds: [], pendingItems: [], newItems: [], updatedItems: [] }],
        ["applyFightResultResponse", { character: { yang: 20 } }],
    ];
    for (const [method, response] of cases) {
        const { render, missionUpdates, initial } = setup();
        render()[method]("other-character", { ...response, missionUpdates });
        assert.equal(render().character.yang, initial.yang, `${method}: ignora otros personajes`);
        render()[method]("character", { ...response, missionUpdates });
        const result = render().character;
        assert.equal(result.yang, 500, method);
        assert.equal(result.inventario[0].id, "reward", method);
        assert.equal(result.puntos_habilidad, 7, method);
        assert.equal(result.stats.reward, true, method);
        assert.equal(result.mission_option.missionsInProgress[0].rewardDelivery.rewardedStepIds[0], 1, method);
        render().leaveGame();
        render()[method]("character", { ...response, missionUpdates });
        assert.equal(render().character, null, `${method}: una respuesta tardía no reabre una sesión`);
    }
});
