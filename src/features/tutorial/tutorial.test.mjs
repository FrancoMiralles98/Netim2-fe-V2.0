import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";
import { IdItem, IdMob, IdMissionsList } from "netim2-shared";
import { getFirstMissionInstruction } from "./first-mission-tutorial.ts";
import { getSelfKnowledgeInstruction } from "./self-knowledge-tutorial.ts";
import { getBlacksmithInstruction } from "./blacksmith-tutorial.ts";
import { getSpecialistInstruction } from "./specialist-tutorial.ts";
import { getEnchanterInstruction } from "./enchanter-tutorial.ts";
import { getGoldsmithInstruction } from "./goldsmith-tutorial.ts";

const require = createRequire(import.meta.url);
const mission = (step = 10) => ({
    id: IdMissionsList.NOMBRE_TUTORIAL_1, status: "in_progress", sequentialSteps: true,
    steps: [
        { id: 10, objectives: [{ id: 11, type: "action", action: { event: "item_equipped" }, quantity: 1 }] },
        { id: 20, objectives: [{ id: 21, type: "hunt", target: { mobIds: [IdMob.PERRO_SALVAJE] }, quantity: 1 }] },
        { id: 30, objectives: [{ id: 31, type: "action", action: { event: "character_healed" }, quantity: 1 }] },
    ],
    progress: { attemptId: "attempt", activeStepId: step, objectivesProgress: [] },
});

const selfKnowledgeMission = () => ({
    id: IdMissionsList.NOMBRE_TUTORIAL_2, status: "in_progress",
    steps: [
        { id: 1, objectives: [{ id: 2, type: "hunt", target: { mobIds: [IdMob.PERRO_SALVAJE] }, quantity: 2 }] },
        { id: 2, objectives: [{ id: 1, type: "action", action: { event: "attribute_point_allocated" }, quantity: 1 }] },
    ],
    progress: { attemptId: "attempt", objectivesProgress: [] },
});

const blacksmithMission = () => ({
    id: IdMissionsList.NOMBRE_TUTORIAL_3, status: "in_progress",
    steps: [{ id: 7, objectives: [{ id: 42, type: "action", action: { event: "equipment_upgraded" }, quantity: 1 }] }],
    progress: { attemptId: "attempt", objectivesProgress: [] },
});

const specialistMission = () => ({
    id: IdMissionsList.NACE_UN_ESPECIALISTA, status: "in_progress",
    steps: [{ id: 1, objectives: [{ id: 8, type: "action", action: { event: "skill_upgraded" }, quantity: 1 }] }],
    progress: { attemptId: "attempt", objectivesProgress: [] },
});

test("Nace un especialista guía la elección antes de la mejora y retoma una especialidad ya elegida", () => {
    const entry = specialistMission();
    assert.equal(getSpecialistInstruction(entry, {}).id, "speciality");
    assert.ok(getSpecialistInstruction(entry, {}).targets.includes("speciality-preview"));
    assert.ok(getSpecialistInstruction(entry, {}).targets.includes("speciality-choose"));
    const character = { especialidad: "corporal" };
    assert.equal(getSpecialistInstruction(entry, character).id, "upgrade-skill");
    assert.equal(getSpecialistInstruction(entry, character).targets[0], "skill-upgrade");
    entry.progress.objectivesProgress = [{ objectiveId: 8, count: 1 }];
    assert.equal(getSpecialistInstruction(entry, character), null);
    entry.status = "ready_to_claim";
    assert.equal(getSpecialistInstruction(entry, character).id, "complete");
    for (const status of ["available", "failed", "reward_claimed"]) {
        assert.equal(getSpecialistInstruction({ ...entry, status }, character), null);
    }
});

test("todas las guías ofrecen una indicación corta para cada control de su acción actual", () => {
    const attributes = selfKnowledgeMission();
    attributes.progress.objectivesProgress = [{ objectiveId: 2, count: 2 }];
    attributes.steps[1].objectives[0].action.attribute = "STR";
    const instructions = [
        getFirstMissionInstruction(mission(10)), getFirstMissionInstruction(mission(20)), getFirstMissionInstruction(mission(30)),
        getSelfKnowledgeInstruction(selfKnowledgeMission()), getSelfKnowledgeInstruction(attributes),
        getBlacksmithInstruction(blacksmithMission()),
        getSpecialistInstruction(specialistMission(), {}), getSpecialistInstruction(specialistMission(), { especialidad: "Corporal" }),
    ];
    for (const instruction of instructions) {
        for (const target of instruction.targets) {
            assert.ok(instruction.contextualMessages[target]?.description, `${instruction.id}: falta mensaje para ${target}`);
        }
    }
    const forge = getBlacksmithInstruction(blacksmithMission()).contextualMessages;
    assert.doesNotMatch(forge["forge-upgrade"].description, /Visitá|inventario|Colocar en forja/);
    assert.match(forge["forge-place"].description, /Colocar en forja/);
    const equip = getFirstMissionInstruction(mission(10)).contextualMessages;
    assert.equal(equip["equip-weapon"].description, "Pulsá Equipar para colocar el arma en tu equipo.");
    const healing = getFirstMissionInstruction(mission(30));
    assert.equal(healing.targets[0], "quick-heal-confirm");
    assert.match(healing.contextualMessages["quick-heal-confirm"].description, /Pulsá Recuperar/);
});

test("Consejos del herrero guía una mejora de equipo y solo finaliza con la confirmación del servidor", () => {
    const entry = blacksmithMission();
    const instruction = getBlacksmithInstruction(entry);
    assert.equal(instruction.section, "herrero");
    assert.equal(instruction.targets[0], "forge-upgrade");
    assert.ok(instruction.targets.includes("forge-place"));
    assert.ok(instruction.targets.includes("forge-equipment"));
    assert.deepEqual(instruction.progress, { count: 0, total: 1 });
    entry.progress.objectivesProgress = [{ objectiveId: 42, count: 1 }];
    assert.equal(getBlacksmithInstruction(entry), null);
    entry.status = "ready_to_claim";
    assert.equal(getBlacksmithInstruction(entry).id, "complete");
    for (const status of ["available", "failed", "reward_claimed"]) {
        assert.equal(getBlacksmithInstruction({ ...entry, status }), null);
    }
    entry.status = "in_progress";
    entry.progress.objectivesProgress = [];
    entry.sequentialSteps = true;
    entry.progress.activeStepId = 999;
    assert.equal(getBlacksmithInstruction(entry), null);
});

test("Conócete a ti mismo acompaña las cantidades reales de caza y luego la asignación de atributos", () => {
    const entry = selfKnowledgeMission();
    entry.progress.objectivesProgress = [{ objectiveId: 2, count: 1 }];
    assert.equal(getSelfKnowledgeInstruction(entry).id, "hunt");
    assert.equal(getSelfKnowledgeInstruction(entry).targets[0], "fight-quantity-two");
    assert.match(getSelfKnowledgeInstruction(entry).contextualMessages["fight-quantity-two"].description, /elegí 2/);
    assert.deepEqual(getSelfKnowledgeInstruction(entry).progress, { count: 1, total: 2 });
    entry.progress.objectivesProgress[0].count = 2;
    assert.equal(getSelfKnowledgeInstruction(entry).id, "attributes");
    assert.deepEqual(getSelfKnowledgeInstruction(entry).targets, ["attributes", "profile"]);
    entry.steps[1].objectives[0].action.attribute = "STR";
    assert.equal(getSelfKnowledgeInstruction(entry).targets[0], "attribute-STR");
    entry.progress.objectivesProgress.push({ objectiveId: 1, count: 1 });
    assert.equal(getSelfKnowledgeInstruction(entry), null);
    entry.status = "ready_to_claim";
    assert.equal(getSelfKnowledgeInstruction(entry).id, "complete");
});

test("la segunda guía respeta los bloqueos del servidor y no aparece para una misión sin aceptar o fallida", () => {
    const entry = selfKnowledgeMission();
    entry.sequentialSteps = true;
    entry.progress.activeStepId = 1;
    entry.progress.objectivesProgress = [{ objectiveId: 2, count: 2 }];
    assert.equal(getSelfKnowledgeInstruction(entry), null);
    entry.progress.activeStepId = 2;
    assert.equal(getSelfKnowledgeInstruction(entry).id, "attributes");
    for (const status of ["available", "failed", "reward_claimed"]) {
        assert.equal(getSelfKnowledgeInstruction({ ...entry, status }), null);
    }
});

test("selecciona las guías aceptadas y prioriza el tutorial más reciente", () => {
    const cache = new Map();
    const load = filename => {
        if (cache.has(filename)) return cache.get(filename);
        const exports = {}; cache.set(filename, exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL(filename, import.meta.url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
        }).outputText, { exports, require: name => name.startsWith(".") ? load(name + ".ts") : require(name) });
        return exports;
    };
    const { getActiveTutorial } = load("./tutorial-definitions.ts");
    const character = { mission_option: { idMissionsDone: [IdMissionsList.NOMBRE_TUTORIAL_1], missionsInProgress: [] } };
    assert.equal(getActiveTutorial(character), null);
    character.mission_option.missionsInProgress.push({ missionId: IdMissionsList.NOMBRE_TUTORIAL_2, attemptId: "second-attempt" });
    assert.equal(getActiveTutorial(character).definition.title, "Conócete a ti mismo");
    const tip = getActiveTutorial(character).definition.tips[0];
    assert.equal(tip.instructionId, "attributes");
    assert.equal(tip.section, "perfil");
    assert.equal(tip.target, "experience");
    assert.equal(getActiveTutorial(character).attempt.attemptId, "second-attempt");
    character.mission_option.idMissionsDone.push(IdMissionsList.NOMBRE_TUTORIAL_2);
    assert.equal(getActiveTutorial(character), null);
    character.mission_option.missionsInProgress.push({ missionId: IdMissionsList.NOMBRE_TUTORIAL_3, attemptId: "forge-attempt" });
    assert.equal(getActiveTutorial(character).definition.title, "Consejos del herrero");
    assert.equal(getActiveTutorial(character).definition.tips[0].target, "forge-preview");
    assert.equal(getActiveTutorial(character).definition.tips[0].placement, "left");
    assert.deepEqual(Array.from(getActiveTutorial(character).definition.tips[0].details, detail => detail.target),
        ["forge-cost", "forge-materials", "forge-success", "forge-durability", "forge-modifiers"]);
    assert.equal(getActiveTutorial(character).definition.tips[0].details[4].placement, "above");
    assert.equal(getActiveTutorial(character).attempt.attemptId, "forge-attempt");
    character.mission_option.idMissionsDone.push(IdMissionsList.NOMBRE_TUTORIAL_3);
    assert.equal(getActiveTutorial(character), null);
    character.mission_option.idMissionsDone.pop();
    character.mission_option.missionsInProgress.at(-1).startedAt = new Date("2026-12-18T10:00:00Z");
    character.mission_option.missionsInProgress.push({ missionId: IdMissionsList.NACE_UN_ESPECIALISTA, attemptId: "specialist-attempt", startedAt: new Date("2026-12-18T10:01:00Z") });
    assert.equal(getActiveTutorial(character).definition.title, "Nace un especialista");
    assert.equal(getActiveTutorial(character).attempt.attemptId, "specialist-attempt");
    const skillTip = getActiveTutorial(character).definition.tips[0];
    assert.equal(skillTip.stepByStep, true);
    assert.equal(skillTip.target, "skill-points");
    assert.deepEqual(Array.from(skillTip.details, detail => detail.target), ["skill-points", "skill-base-values", "skill-damage-scaling"]);
    character.mission_option.missionsInProgress.push({ missionId: IdMissionsList.NOMBRE_TUTORIAL_4, attemptId: "enchant-attempt", startedAt: new Date("2026-12-18T10:02:00Z") });
    const allEnchantTips = getActiveTutorial(character).definition.tips;
    const equipmentTip = allEnchantTips.find(tip => tip.id === "enchant-equipment-details");
    assert.equal(equipmentTip.instructionId, "add");
    assert.equal(equipmentTip.stepByStep, true);
    assert.deepEqual(Array.from(equipmentTip.details, detail => detail.target), ["enchant-equipment-rarity", "enchant-equipment-level", "enchant-equipment-type"]);
    assert.ok(equipmentTip.details.every(detail => detail.value.includes("signo ?")));
    const catalogTip = allEnchantTips.find(tip => tip.id === "enchant-possible-bonuses");
    assert.equal(catalogTip.instructionId, "change");
    assert.equal(catalogTip.section, "encantador");
    assert.equal(catalogTip.target, "enchant-possible-bonuses");
    assert.match(catalogTip.description, /lista de bonus que puede obtener este equipo/);
    const enchantTips = allEnchantTips.filter(tip => tip.id === "enchant-added-bonus-explanation");
    assert.equal(getActiveTutorial(character).definition.title, "Consejos del encantador");
    assert.deepEqual(Array.from(enchantTips, tip => tip.instructionId), ["buy-change", "change"]);
    assert.ok(enchantTips.every(tip => tip.stepByStep && tip.target === "enchant-added-bonus"));
    assert.deepEqual(Array.from(enchantTips[0].details, detail => detail.target), ["enchant-added-name", "enchant-added-tier", "enchant-added-percentage"]);
    assert.equal(enchantTips[0].id, enchantTips[1].id, "el consejo se recuerda entre pasos y no se repite al ir a cambiar");
    character.mission_option.missionsInProgress.push({ missionId: IdMissionsList.NOMBRE_TUTORIAL_5, attemptId: "goldsmith-attempt", startedAt: new Date("2026-12-18T10:03:00Z") });
    const goldsmith = getActiveTutorial(character);
    assert.equal(goldsmith.definition.missionId, IdMissionsList.NOMBRE_TUTORIAL_5);
    assert.equal(goldsmith.attempt.attemptId, "goldsmith-attempt");
    const fragmentTip = goldsmith.definition.tips.find(tip => tip.instructionId === "open-fragment");
    assert.equal(fragmentTip.target, "goldsmith-fragment");
    assert.equal(fragmentTip.section, "perfil");
    assert.match(fragmentTip.description, /Netims/);
    const insertionTip = goldsmith.definition.tips.find(tip => tip.id === "goldsmith-slots-and-chance");
    assert.equal(goldsmith.definition.tips.some(tip => tip.id === "goldsmith-empty-equipment-slot"), false);
    const receivedItems = fragmentTip.details;
    assert.deepEqual(Array.from(receivedItems, detail => detail.target), ["goldsmith-fragment", "goldsmith-fragment", "goldsmith-inventory-slot-equipment"]);
    assert.match(receivedItems[2].value, /ranura vacía.*engarzar una piedra/);
    assert.equal(insertionTip.stepByStep, true);
    assert.deepEqual(Array.from(insertionTip.details, detail => detail.target), ["goldsmith-slot", "goldsmith-success"]);
});

test("acompaña equipamiento, caza y curación por el paso del servidor, sin asumir IDs consecutivos", () => {
    assert.equal(getFirstMissionInstruction(mission(10)).id, "equip");
    assert.equal(getFirstMissionInstruction(mission(20)).id, "hunt");
    assert.equal(getFirstMissionInstruction(mission(30)).id, "heal");
    assert.equal(getFirstMissionInstruction({ ...mission(), status: "ready_to_claim" }).id, "complete");
    for (const status of ["available", "failed", "reward_claimed"]) {
        assert.equal(getFirstMissionInstruction({ ...mission(), status }), null);
    }
});

test("no adelanta una guía por objetivos bloqueados o ya completados", () => {
    const entry = mission();
    entry.progress.objectivesProgress = [{ objectiveId: 11, count: 1 }];
    assert.equal(getFirstMissionInstruction(entry), null);
    entry.progress.activeStepId = 999;
    assert.equal(getFirstMissionInstruction(entry), null);
    entry.progress.activeStepId = 20;
    entry.steps[1].objectives[0].target.mobIds = [IdMob.PERRO_SALVAJE + 1];
    assert.equal(getFirstMissionInstruction(entry), null);
});

const flush = () => new Promise(resolve => setImmediate(resolve));
const setup = () => {
    const states = [], effects = [], pendingEffects = [], requests = [], applied = [];
    let stateIndex = 0, effectIndex = 0, responseMission = mission(), fail = false, defer = null;
    const character = { id: "character", equipo_1: [], equipo_2: [], equipo_3: [], inventario: [], hab: [], puntos_habilidad: 2, puntos_atributos: 5,
        atributos: { VIT: { lvPoints: 0 }, STR: { lvPoints: 0 }, INT: { lvPoints: 0 }, DEX: { lvPoints: 0 } },
        stats: { general: { hp: { actual: 100 } } } };
    const session = {
        runCharacterMutation: async (_id, action) => action(),
        applyMissionListResponse: (...args) => applied.push(args),
    };
    const react = {
        useState(initial) {
            const index = stateIndex++;
            if (!(index in states)) states[index] = initial;
            return [states[index], value => { states[index] = typeof value === "function" ? value(states[index]) : value; }];
        },
        useEffect(effect, dependencies) {
            const index = effectIndex++;
            const previous = effects[index];
            if (previous && dependencies.every((value, key) => Object.is(value, previous.dependencies[key]))) return;
            previous?.cleanup?.();
            effects[index] = { dependencies };
            pendingEffects.push(() => { effects[index].cleanup = effect(); });
        },
    };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./useTutorialMission.ts", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, {
        exports, AbortController,
        require(name) {
            if (name === "react") return react;
            if (name === "netim2-shared") return require(name);
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => session };
            if (name.endsWith("character-missions.services")) return {
                getCharacterMissionsRequest: async (id, signal) => {
                    requests.push({ id, signal });
                    if (defer) await defer;
                    if (fail) throw Error("offline");
                    return { active: responseMission ? [responseMission] : [], available: [], idMissionsDone: [] };
                },
            };
            throw Error(`Unexpected import: ${name}`);
        },
    });
    return {
        character, requests, applied,
        setMission(value) { responseMission = value; },
        setFailure(value) { fail = value; },
        setDeferred(value) { defer = value; },
        render(inFight = false, missionId = IdMissionsList.NOMBRE_TUTORIAL_1) {
            stateIndex = 0; effectIndex = 0;
            const result = exports.useTutorialMission(character, "attempt", inFight, missionId);
            pendingEffects.splice(0).forEach(effect => effect());
            return result;
        },
        unmount() { effects.forEach(effect => effect.cleanup?.()); },
    };
};

test("retoma el intento activo y sincroniza después de equipar y curarse sin consultar en cada render", async () => {
    const state = setup();
    state.render(); await flush();
    assert.equal(state.render().state.mission.progress.activeStepId, 10);
    assert.equal(state.requests.length, 1);
    state.setMission(mission(20));
    state.character.equipo_1 = [{ idItem: 1 }];
    state.render(); await flush();
    assert.equal(state.render().state.mission.progress.activeStepId, 20);
    state.setMission(mission(30));
    state.render(true); await flush();
    assert.equal(state.requests.length, 2);
    state.render(false); await flush();
    assert.equal(state.render().state.mission.progress.activeStepId, 30);
    state.setMission({ ...mission(30), status: "ready_to_claim" });
    state.character.stats.general.hp.actual = 90;
    state.render(); await flush();
    assert.equal(state.render().state.mission.status, "ready_to_claim");
    assert.equal(state.requests.length, 4);
    state.unmount();
});

test("consulta el progreso de la segunda misión al volver del combate y después de asignar atributos", async () => {
    const state = setup();
    const render = inFight => state.render(inFight, IdMissionsList.NOMBRE_TUTORIAL_2);
    const entry = selfKnowledgeMission();
    state.setMission(entry);
    render(); await flush();
    assert.equal(render().state.mission.id, IdMissionsList.NOMBRE_TUTORIAL_2);
    render(true); await flush();
    assert.equal(state.requests.length, 1);
    state.setMission({ ...entry, progress: { ...entry.progress, objectivesProgress: [{ objectiveId: 2, count: 2 }] } });
    render(false); await flush();
    assert.equal(getSelfKnowledgeInstruction(render().state.mission).id, "attributes");
    state.character.puntos_atributos--;
    state.character.atributos.STR.lvPoints++;
    state.setMission({ ...entry, status: "ready_to_claim" });
    render(); await flush();
    assert.equal(getSelfKnowledgeInstruction(render().state.mission).id, "complete");
    assert.equal(state.requests.length, 3);
    render(); await flush();
    assert.equal(state.requests.length, 3);
    state.unmount();
});

test("la guía de forja espera la animación, conserva el objetivo tras un fallo y confirma la mejora exitosa", async () => {
    const state = setup();
    const render = paused => state.render(paused, IdMissionsList.NOMBRE_TUTORIAL_3);
    state.character.inventario = [{ id: "sword", upgradeLv: 0 }];
    state.setMission(blacksmithMission());
    render(false); await flush();
    assert.equal(getBlacksmithInstruction(render(false).state.mission).id, "upgrade");
    render(true);
    state.character.inventario = [{ id: "sword", upgradeLv: 0, durability: 2 }];
    render(true); await flush();
    assert.equal(state.requests.length, 1);
    render(false); await flush();
    assert.equal(getBlacksmithInstruction(render(false).state.mission).id, "upgrade");
    assert.equal(state.requests.length, 2);
    render(true);
    state.character.inventario = [{ id: "sword", upgradeLv: 1, durability: 2 }];
    state.setMission({ ...blacksmithMission(), status: "ready_to_claim" });
    render(true); await flush();
    assert.equal(state.requests.length, 2);
    render(false); await flush();
    assert.equal(getBlacksmithInstruction(render(false).state.mission).id, "complete");
    assert.equal(state.requests.length, 3);
    state.unmount();
});

test("sincroniza la misión al elegir especialidad y subir una habilidad, sin completar por la elección sola", async () => {
    const state = setup();
    const render = () => state.render(false, IdMissionsList.NACE_UN_ESPECIALISTA);
    state.setMission(specialistMission());
    render(); await flush();
    assert.equal(getSpecialistInstruction(render().state.mission, state.character).id, "speciality");
    state.character.especialidad = "corporal";
    state.character.hab = [{ id: 1, mastery: "N", lv: 0 }];
    render(); await flush();
    assert.equal(getSpecialistInstruction(render().state.mission, state.character).id, "upgrade-skill");
    assert.equal(state.requests.length, 2);
    state.character.hab = [{ id: 1, mastery: "N", lv: 1 }];
    state.character.puntos_habilidad--;
    state.setMission({ ...specialistMission(), status: "ready_to_claim" });
    render(); await flush();
    assert.equal(getSpecialistInstruction(render().state.mission, state.character).id, "complete");
    assert.equal(state.requests.length, 3);
    state.unmount();
});

test("la guía del encantador se sincroniza tras compras y espera a que termine la animación del bonus", async () => {
    const state = setup();
    const entry = { ...mission(), id: IdMissionsList.NOMBRE_TUTORIAL_4, steps: [
        { id: 10, objectives: [{ id: 11, type: "action", action: { event: "item_purchased", idItem: IdItem.FUERZA_VERDE }, quantity: 3 }] },
        { id: 20, objectives: [{ id: 21, type: "action", action: { event: "equipment_bonus_added" }, quantity: 1 }] },
    ] };
    state.setMission(entry);
    const render = (paused = false) => state.render(paused, IdMissionsList.NOMBRE_TUTORIAL_4);
    render(); await flush();
    assert.equal(getEnchanterInstruction(render().state.mission).id, "buy-add");
    const purchased = structuredClone(entry);
    purchased.progress.activeStepId = 20;
    purchased.progress.objectivesProgress = [{ objectiveId: 11, count: 3 }];
    state.setMission(purchased);
    state.character.inventario = [{ type: "utility", idItem: IdItem.FUERZA_VERDE, cantidad: 3 }];
    render(); await flush();
    assert.equal(getEnchanterInstruction(render().state.mission).id, "add");
    const requestsBefore = state.requests.length;
    render(true);
    state.character.inventario = [{ type: "utility", idItem: IdItem.FUERZA_VERDE, cantidad: 2 }];
    render(true); await flush();
    assert.equal(state.requests.length, requestsBefore);
    state.setMission({ ...purchased, status: "ready_to_claim" });
    render(); await flush();
    assert.equal(getEnchanterInstruction(render().state.mission).id, "complete");
    assert.equal(state.requests.length, requestsBefore + 1);
    state.unmount();
});

test("el Orfebre sigue la apertura del fragmento y espera el final de la animación del intento", async () => {
    const state = setup();
    const entry = { ...mission(), id: IdMissionsList.NOMBRE_TUTORIAL_5, steps: [
        { id: 10, objectives: [{ id: 41, type: "action", action: { event: "try_equipment_stone_added" }, quantity: 1 }] },
    ] };
    const fragment = { type: "utility", type_utility: "chest", idItem: IdItem.FRAGMENTO_SUPERFICIAL_NETIM, cantidad: 2 };
    state.character.inventario = [fragment];
    state.setMission(entry);
    const render = (paused = false) => state.render(paused, IdMissionsList.NOMBRE_TUTORIAL_5);
    render(); await flush();
    assert.equal(getGoldsmithInstruction(render().state.mission, state.character).id, "open-fragment");
    state.character.inventario = [{ ...fragment, cantidad: 1 }, { type: "utility", type_utility: "piedra", idItem: IdItem.PIEDRA_DE_IRA, cantidad: 1 }];
    render(); await flush();
    assert.equal(getGoldsmithInstruction(render().state.mission, state.character).id, "insert");
    const before = state.requests.length;
    render(true);
    state.character.inventario = [{ ...fragment, cantidad: 1 }];
    state.setMission({ ...entry, status: "ready_to_claim" });
    render(true); await flush();
    assert.equal(state.requests.length, before, "espera tanto la petición como el resultado animado");
    render(); await flush();
    assert.equal(state.requests.length, before + 1);
    assert.equal(getGoldsmithInstruction(render().state.mission, state.character).id, "complete");
    state.unmount();
});

test("permite reintentar la consulta fallida y descarta otros intentos", async () => {
    const state = setup();
    state.setFailure(true); state.render(); await flush();
    assert.equal(state.render().state.status, "error");
    state.setFailure(false); state.render().retry(); state.render(); await flush();
    assert.equal(state.render().state.status, "ready");
    state.setMission({ ...mission(), progress: { ...mission().progress, attemptId: "other" } });
    state.character.equipo_2 = [];
    state.render(); await flush();
    assert.equal(state.render().state.mission, undefined);
    state.unmount();
});

test("una respuesta tardía no actualiza la sesión después de abandonar la guía", async () => {
    const state = setup();
    let resolve;
    state.setDeferred(new Promise(done => { resolve = done; }));
    state.render();
    state.unmount();
    resolve(); await flush();
    assert.equal(state.requests[0].signal.aborted, true);
    assert.equal(state.applied.length, 0);
});

test("el resaltado elige controles visibles y habilitados, respetando el diálogo que está abierto", () => {
    const hidden = { closest: () => true };
    const disabled = { closest: () => false, matches: () => true };
    const button = { closest: () => false, matches: () => false, getClientRects: () => [{}] };
    const dialogButton = { ...button };
    let dialogs = [], blockingModal = null;
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./useTutorialHighlight.ts", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, {
        exports, require,
        getComputedStyle: () => ({ visibility: "visible" }),
        document: {
            querySelector: () => blockingModal,
            querySelectorAll: selector => selector === "dialog[open]" ? dialogs
                : selector.includes('"weapon"') ? [hidden, disabled, button] : [dialogButton],
        },
    });
    const find = () => exports.findTutorialTarget(["weapon", "fight"]);
    assert.equal(find().element, button);
    dialogs = [{ contains: element => element === dialogButton }];
    assert.equal(find().element, dialogButton);
    dialogs = [{ contains: () => false }];
    assert.equal(find(), null);
    dialogs = []; blockingModal = {};
    assert.equal(find(), null);
});
