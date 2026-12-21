import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { IdItem, IdMissionsList } from "netim2-shared";
import { getEnchanterInstruction, getEnchanterEquipmentTargets } from "./enchanter-tutorial.ts";

export const enchanterMission = () => ({
    id: IdMissionsList.NOMBRE_TUTORIAL_4, status: "in_progress", sequentialSteps: true,
    steps: [
        { id: 10, objectives: [{ id: 1.1, type: "action", action: { event: "item_purchased", idItem: IdItem.FUERZA_VERDE }, quantity: 3 }] },
        { id: 20, objectives: [{ id: 2.1, type: "action", action: { event: "equipment_bonus_added" }, quantity: 1 }] },
        { id: 30, objectives: [{ id: 3.1, type: "action", action: { event: "item_purchased", idItem: IdItem.MAGIA_VERDE }, quantity: 3 }] },
        { id: 40, objectives: [{ id: 4.1, type: "action", action: { event: "equipment_bonus_changed" }, quantity: 1 }] },
    ],
    progress: { attemptId: "enchanter-attempt", activeStepId: 10, objectivesProgress: [] },
});

test("guía compras parciales, añadido y cambio siguiendo el objetivo confirmado y sus IDs reales", () => {
    const entry = enchanterMission();
    assert.equal(getEnchanterInstruction(entry).id, "buy-add");
    assert.ok(getEnchanterInstruction(entry).targets.includes(`shop-item-${IdItem.FUERZA_VERDE}`));
    entry.progress.objectivesProgress = [{ objectiveId: 1.1, count: 2 }];
    assert.match(getEnchanterInstruction(entry).description, /faltan 1 unidades/);
    entry.progress.objectivesProgress[0].count = 3;
    assert.equal(getEnchanterInstruction(entry), null, "no adelanta un paso secuencial sin confirmación del servidor");
    for (const [step, expected] of [[20, "add"], [30, "buy-change"], [40, "change"]]) {
        entry.progress.activeStepId = step;
        assert.equal(getEnchanterInstruction(entry).id, expected);
    }
    entry.sequentialSteps = false;
    assert.equal(getEnchanterInstruction(entry).id, "add", "también respeta el primer objetivo pendiente si el catálogo no es secuencial");
    entry.status = "ready_to_claim";
    assert.equal(getEnchanterInstruction(entry).id, "complete");
    for (const status of ["available", "failed", "reward_claimed"]) assert.equal(getEnchanterInstruction({ ...entry, status }), null);
});

test("si se agotan los intentos, ofrece comprar más sin dar el objetivo por terminado", () => {
    const entry = enchanterMission(); entry.progress.activeStepId = 20;
    assert.equal(getEnchanterInstruction(entry, { inventario: [] }).section, "general");
    const withMaterial = { inventario: [{ type: "utility", idItem: IdItem.FUERZA_VERDE, cantidad: 1 }] };
    assert.equal(getEnchanterInstruction(entry, withMaterial).section, "encantador");
    assert.equal(getEnchanterInstruction(entry, withMaterial).id, "add");
    entry.progress.activeStepId = 40;
    assert.equal(getEnchanterInstruction(entry, withMaterial).section, "general");
});

test("la indicación se acorta a la acción visible sin cambiar el paso confirmado de la misión", () => {
    const entry = enchanterMission(); entry.progress.activeStepId = 20;
    const instruction = getEnchanterInstruction(entry);
    assert.equal(instruction.id, "add");
    assert.match(instruction.contextualMessages["enchant-place"].description, /Pulsá Añadir al Encantador/);
    assert.match(instruction.contextualMessages["enchant-add-tab"].description, /ya está en el pedestal/);
    assert.doesNotMatch(instruction.contextualMessages["enchant-add-tab"].description, /Visitá|inventario|acciones/);
    assert.match(instruction.contextualMessages["enchant-add-action"].description, /probabilidad de éxito/);
    entry.progress.activeStepId = 40;
    const change = getEnchanterInstruction(entry);
    assert.equal(change.id, "change");
    assert.match(change.contextualMessages["enchant-change-tab"].description, /sección Cambiar Bonus/);
    entry.progress.activeStepId = 10;
    const purchase = getEnchanterInstruction(entry);
    assert.match(purchase.contextualMessages[`shop-buy-${IdItem.FUERZA_VERDE}`].description, /cantidad|unidades/);
    assert.doesNotMatch(purchase.contextualMessages[`shop-buy-${IdItem.FUERZA_VERDE}`].description, /Entrá|catálogo/);
});

test("solo señala equipos compatibles con el material verde y la acción pendiente", () => {
    const actions = { lowLevelMax: 15, regularBonusLimit: 4, add: { low: { idItem: IdItem.FUERZA_VERDE } }, change: { low: { idItem: IdItem.MAGIA_VERDE } } };
    const item = { type: "equip", lvReq: 15, legendary: false, explicitBonus: [] };
    assert.equal(getEnchanterEquipmentTargets(item, actions), "enchant-equipment-add");
    item.explicitBonus = [{}];
    assert.equal(getEnchanterEquipmentTargets(item, actions), "enchant-equipment-add enchant-equipment-change");
    item.explicitBonus = [{}, {}, {}, {}];
    assert.equal(getEnchanterEquipmentTargets(item, actions), "enchant-equipment-change", "el quinto bonus requiere otro material");
    assert.equal(getEnchanterEquipmentTargets({ ...item, lvReq: 16 }, actions), undefined);
    assert.equal(getEnchanterEquipmentTargets({ ...item, legendary: true }, actions), undefined);
});

test("el resaltado puede guiar al filtro o página que revela el ítem sin adelantar la compra", () => {
    const button = { closest: () => null, matches: () => false, getClientRects: () => [1] };
    let selectorSeen;
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./useTutorialHighlight.ts", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require: () => ({}), getComputedStyle: () => ({ visibility: "visible" }), document: {
        querySelector: () => null,
        querySelectorAll: selector => { if (selector === "dialog[open]") return []; selectorSeen = selector; return [button]; },
    } });
    assert.equal(exports.findTutorialTarget([`shop-item-${IdItem.FUERZA_VERDE}`]).element, button);
    assert.ok(selectorSeen.includes(`data-tutorial-reveal-item~="${IdItem.FUERZA_VERDE}"`));
});
