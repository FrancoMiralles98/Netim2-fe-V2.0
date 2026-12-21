import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { getItemImagePath } from "../../../inventory/getItemImagePath.ts";

const jsx = (type, props, key) => ({ type, props, key });
const find = (tree, type) => {
    if (Array.isArray(tree)) return tree.flatMap(node => find(node, type));
    if (!tree?.props) return [];
    return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
};
const load = filename => {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL(filename, import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require(name) {
        if (name === "react") return { useId: () => "detail" };
        if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
        if (name === "./MissionRewardGroup") return { MissionRewardGroup: "MissionRewardGroup" };
        if (name === "./mission-objective-label") return { getMissionObjectiveLabel: () => "Objetivo" };
        if (name === "./MissionCard") return { MissionStatusBadge: "MissionStatusBadge" };
        if (name.endsWith("getItemImagePath")) return { getItemImagePath };
        if (name.endsWith(".css")) return {};
        throw Error(`Unexpected import: ${name}`);
    } });
    return exports;
};

test("al alternar misiones no repite claves hermanas ni conserva la descripción de otra misión", () => {
    const { MissionDetail } = load("./MissionDetail.tsx");
    const character = { id: "character", reino: "jinno", exp_next_lv: 100 };
    const entries = [1, 2].map(id => ({
        id, name: `Misión ${id}`, description: `Descripción exclusiva ${id}`, category: "side", owner: "orfebre", status: "in_progress",
        progress: { attemptId: `attempt-${id}`, activeStepId: 1, objectivesProgress: [] },
        steps: [{ id: 1, objectives: [{ id: 1, type: "action", action: { event: "item_equipped" }, quantity: 1 }] }],
        rewards: [],
    }));
    const assertUniqueKeys = tree => {
        if (Array.isArray(tree)) {
            const keys = tree.filter(node => node?.key !== undefined && node?.key !== null).map(node => String(node.key));
            assert.equal(new Set(keys).size, keys.length, "cada bloque hermano debe tener una clave distinta");
            tree.forEach(assertUniqueKeys);
        } else if (tree?.props) assertUniqueKeys(tree.props.children);
    };
    let previousKey;
    for (const index of [0, 1, 0, 1, 0]) {
        const mission = entries[index];
        const tree = MissionDetail({ character, mission, isClaiming: false });
        assertUniqueKeys(tree);
        const descriptions = find(tree, "p").filter(node => node.props.tabIndex === 0);
        assert.equal(descriptions.length, 1);
        assert.equal(descriptions[0].props.children, mission.description);
        assert.notEqual(tree.key, previousKey, "otra misión reinicia el detalle y sus áreas de scroll");
        previousKey = tree.key;
    }
    const mission = entries[0];
    const initialKey = MissionDetail({ character, mission, isClaiming: false }).key;
    assert.equal(MissionDetail({ character, mission: { ...mission, status: "ready_to_claim" }, isClaiming: false }).key, initialKey, "actualizar progreso mantiene el mismo detalle");
    assert.notEqual(MissionDetail({ character, mission: { ...mission, progress: { ...mission.progress, attemptId: "new-attempt" } }, isClaiming: false }).key, initialKey);
});

test("NPC y diario distinguen recompensas iniciales, de pasos y finales con el equipo resuelto para la raza", () => {
    const { MissionDetail } = load("./MissionDetail.tsx");
    const initialGear = { type: "item", itemId: 1, item: { idItem: 1, name: "Arma compatible" } };
    const finalGear = { type: "item", itemId: 2, item: { idItem: 2, name: "Armadura compatible" } };
    const progress = { attemptId: "attempt", activeStepId: 1, objectivesProgress: [] };
    const mission = { id: 1, name: "Práctica", description: "", category: "tutorial", owner: "capitan", status: "in_progress", progress,
        acceptRewards: [{ type: "yang", amount: 10 }], rewards: [{ type: "exp", amount: 20 }],
        resolvedRaceEquipmentRewards: [{ grantOn: "accept", rewards: [initialGear] }, { grantOn: "claim", rewards: [finalGear] }],
        steps: [{ id: 1, objectives: [{ id: 1, type: "action", action: { event: "item_equipped" }, quantity: 1 }], rewards: [{ type: "yang", amount: 5 }] }],
    };
    const character = { id: "character", raza: "guerrero", reino: "jinno", exp_next_lv: 100,
        mission_option: { missionsInProgress: [{ ...progress, missionId: 1, rewardDelivery: { acceptRewardsGranted: true, rewardedStepIds: [1] } }] } };
    const before = structuredClone({ character, mission });
    const tree = MissionDetail({ character, mission, isClaiming: false });
    const groups = find(tree, "MissionRewardGroup");
    const initial = groups.find(node => node.props.title === "Al aceptar la misión").props;
    const step = groups.find(node => node.props.title === "Al completar el paso 1").props;
    const final = groups.find(node => node.props.title === "Al reclamar la misión").props;
    assert.equal(initial.received, true);
    assert.equal(step.received, true, "usa el registro actual del personaje aunque el detalle todavía tenga el anterior");
    assert.equal(final.received, false);
    assert.deepEqual(Array.from(initial.rewards), [mission.acceptRewards[0], initialGear]);
    assert.deepEqual(Array.from(final.rewards), [mission.rewards[0], finalGear]);
    assert.equal(groups.filter(node => node.props.title === "Al completar el paso 1").length, 1);
    assert.deepEqual({ character, mission }, before);
    delete character.mission_option;
    mission.status = "available";
    assert.equal(find(MissionDetail({ character, mission, isClaiming: false }), "MissionRewardGroup").find(node => node.props.title === "Al completar el paso 1").props.received, undefined, "no marca entregada una recompensa solo por mostrarla");
});
