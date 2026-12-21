import assert from "node:assert/strict";
import test from "node:test";
import { IdItem, IdMissionsList } from "netim2-shared";
import { getGoldsmithInstruction, getGoldsmithInventoryTargets, goldsmithFragmentTips } from "./goldsmith-tutorial.ts";

const mission = () => ({
    id: IdMissionsList.NOMBRE_TUTORIAL_5, status: "in_progress", sequentialSteps: true,
    steps: [{ id: 10, objectives: [{ id: 41, type: "action", action: { event: "try_equipment_stone_added" }, quantity: 1 }] }],
    progress: { attemptId: "goldsmith-attempt", activeStepId: 10, objectivesProgress: [] },
});
const fragment = { id: "fragment", type: "utility", type_utility: "chest", idItem: IdItem.FRAGMENTO_SUPERFICIAL_NETIM, cantidad: 2 };
const stone = { id: "stone", type: "utility", type_utility: "piedra", idItem: IdItem.PIEDRA_DE_IRA, cantidad: 1 };
const equipment = { id: "equipment", type: "equip", slot: 1, piedras: [] };

test("explica el fragmento al recibirlo en el Orfebre o verlo en Perfil, incluso si ya había una piedra", () => {
    const instruction = getGoldsmithInstruction(mission(), { inventario: [stone, fragment] });
    assert.equal(instruction.id, "insert");
    const keys = new Set();
    for (const section of ["perfil", "orfebre"]) {
        for (const instructionId of ["open-fragment", "insert"]) {
            const tips = goldsmithFragmentTips.filter(tip => tip.section === section && tip.instructionId === instructionId);
            assert.equal(tips.length, 1);
            const tip = tips[0];
            keys.add(tip.id);
            assert.equal(tip.target, "goldsmith-fragment");
            assert.equal(tip.stepByStep, true);
            assert.equal(tip.details.length, 3);
            assert.match(tip.details[0].value, /Este ítem se puede obtener de los Netims/);
            assert.match(tip.details[1].value, /bonus/);
            assert.ok(tip.details.slice(0, 2).every(detail => detail.target === "goldsmith-fragment"));
            assert.equal(tip.details[2].target, "goldsmith-inventory-slot-equipment");
            assert.match(tip.details[2].value, /ranura vacía.*engarzar una piedra/);
        }
    }
    assert.equal(keys.size, 1, "el consejo no se repite al cambiar de pantalla después de entenderlo");
});

test("guía al fragmento del inventario y luego al Orfebre cuando la apertura entrega una piedra", () => {
    const entry = mission();
    const character = { inventario: [fragment, equipment] };
    const opening = getGoldsmithInstruction(entry, character);
    assert.equal(opening.id, "open-fragment");
    assert.equal(opening.section, "perfil");
    assert.equal(opening.targets[0], "goldsmith-open-fragment");
    character.inventario = [{ ...fragment, cantidad: 1 }, equipment, stone];
    const inserting = getGoldsmithInstruction(entry, character);
    assert.equal(inserting.id, "insert");
    assert.equal(inserting.section, "orfebre");
    assert.deepEqual(inserting.progress, { count: 0, total: 1 });
    for (const instruction of [opening, inserting]) {
        for (const target of instruction.targets) assert.ok(instruction.contextualMessages[target]?.description, target);
    }
    assert.equal(entry.progress.objectivesProgress.length, 0, "abrir y preparar no completa el intento");
});

test("retoma una piedra existente y solo finaliza cuando el servidor confirma la misión", () => {
    const entry = mission(), character = { inventario: [stone, equipment] };
    assert.equal(getGoldsmithInstruction(entry, character).id, "insert");
    entry.progress.objectivesProgress = [{ objectiveId: 41, count: 1 }];
    assert.equal(getGoldsmithInstruction(entry, character), null);
    entry.status = "ready_to_claim";
    assert.equal(getGoldsmithInstruction(entry, character).id, "complete");
    assert.doesNotMatch(getGoldsmithInstruction(entry, character).description, /éxito|correctamente/);
    for (const status of ["available", "failed", "reward_claimed"]) assert.equal(getGoldsmithInstruction({ ...entry, status }, character), null);
});

test("no señala piedras rotas, cofres ajenos, ranuras llenas ni piedras duplicadas", () => {
    assert.equal(getGoldsmithInventoryTargets(fragment), "goldsmith-fragment");
    assert.equal(getGoldsmithInventoryTargets({ ...fragment, cantidad: 0 }), undefined);
    assert.equal(getGoldsmithInventoryTargets({ ...fragment, idItem: 123 }), undefined);
    assert.equal(getGoldsmithInventoryTargets(equipment), undefined);
    assert.equal(getGoldsmithInventoryTargets(equipment, true), "goldsmith-equipment");
    assert.equal(getGoldsmithInventoryTargets({ ...equipment, piedras: [{ idItem: stone.idItem }] }, true), undefined);
    assert.equal(getGoldsmithInventoryTargets(stone, true), undefined, "primero necesita colocar equipo");
    assert.equal(getGoldsmithInventoryTargets(stone, true, equipment), "goldsmith-stone");
    assert.equal(getGoldsmithInventoryTargets(stone, true, { ...equipment, slot: 2, piedras: [{ idItem: stone.idItem }] }), undefined);
    assert.equal(getGoldsmithInventoryTargets({ ...stone, idItem: 0 }, true, equipment), undefined);
    assert.equal(getGoldsmithInventoryTargets({ ...stone, cantidad: 0 }, true, equipment), undefined);
});

test("si no quedan piedras ni fragmentos indica dónde reponerlos sin adelantar el objetivo", () => {
    const entry = mission();
    const instruction = getGoldsmithInstruction(entry, { inventario: [{ ...stone, idItem: 0 }] });
    assert.equal(instruction.id, "open-fragment");
    assert.equal(instruction.section, "explorar");
    assert.match(instruction.description, /Netims/);
    assert.equal(getGoldsmithInstruction(entry, { inventario: [fragment, { ...stone, idItem: 0 }] }).section, "perfil");
});

test("respeta pasos bloqueados, cantidades y el objetivo de éxito si el catálogo lo exige", () => {
    const entry = mission();
    entry.progress.activeStepId = 999;
    assert.equal(getGoldsmithInstruction(entry, { inventario: [stone] }), null);
    entry.progress.activeStepId = 10;
    entry.steps[0].objectives[0].action.event = "equipment_stone_added";
    entry.steps[0].objectives[0].quantity = 2;
    entry.progress.objectivesProgress = [{ objectiveId: 41, count: 1 }];
    assert.deepEqual(getGoldsmithInstruction(entry, { inventario: [stone] }).progress, { count: 1, total: 2 });
    entry.steps[0].objectives[0].action.event = "chest_opened";
    assert.equal(getGoldsmithInstruction(entry, { inventario: [stone, fragment] }).id, "open-fragment");
});
