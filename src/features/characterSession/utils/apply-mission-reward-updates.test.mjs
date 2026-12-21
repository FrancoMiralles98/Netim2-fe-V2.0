import assert from "node:assert/strict";
import test from "node:test";
import { applyCharacterActionResponse, applyMissionRewardUpdatesToCharacter } from "./apply-mission-reward-updates.ts";
import { applyMissionAcceptToCharacter, applyMissionListToCharacter } from "./apply-mission-response.ts";
import { applySplitInventoryResponseToCharacter } from "./apply-split-inventory-response.ts";
import { applyShopSaleResponseToCharacter } from "./apply-shop-sale-response.ts";

const progress = { missionId: 1, attemptId: "attempt", startedAt: "2026-12-19T12:00:00Z",
    completedAt: "2026-12-19T12:10:00Z", objectivesProgress: [{ objectiveId: 1, count: 1 }],
    rewardDelivery: { acceptRewardsGranted: true, rewardedStepIds: [1] } };
const rewardItem = { id: "reward", type: "utility", cantidad: 5 };
const base = () => ({ id: "character", yang: 100, inventario: [{ id: "old", type: "utility", cantidad: 2 }],
    mission_option: { idMissionsDone: [], missionsInProgress: [] } });
const updates = { changes: { yang: 180, inventario: [rewardItem], lv: 5, puntos_atributos: 3, puntos_habilidad: 2,
    stats: { hp: 120 }, atributos: { VIT: { lvPoints: 5, bonusPoints: 0 } } }, idMissionsDone: [9], missionsInProgress: [progress] };

test("aceptar entrega inventario y recursos sin duplicar el intento; consultar aplica también recompensas de pasos", () => {
    const source = base(), before = structuredClone(source);
    const accepted = applyMissionAcceptToCharacter(source, { mission: { id: 1, progress }, missionUpdates: updates });
    assert.equal(accepted.yang, 180);
    assert.deepEqual(accepted.inventario, [rewardItem]);
    assert.equal(accepted.lv, 5);
    assert.ok(accepted.mission_option.missionsInProgress[0].completedAt instanceof Date);
    assert.deepEqual(accepted.mission_option.missionsInProgress[0].rewardDelivery, progress.rewardDelivery);
    const listed = applyMissionListToCharacter(accepted, { active: [{ progress }], available: [], idMissionsDone: [9], missionUpdates: updates });
    assert.deepEqual(listed, accepted);
    assert.deepEqual(applyMissionRewardUpdatesToCharacter(listed, { missionUpdates: updates }), accepted, "un snapshot repetido no suma recompensas");
    assert.deepEqual(source, before);
});

test("el snapshot se aplica después de la compra y prevalece sobre el gasto y los deltas del inventario", () => {
    const response = { yang: 50, newItems: [{ id: "bought", type: "utility", cantidad: 1 }], updatedItems: [], missionUpdates: updates };
    const result = applyCharacterActionResponse(base(), response, (character, data) => ({ ...applySplitInventoryResponseToCharacter(character, data), yang: data.yang }));
    assert.equal(result.yang, 180);
    assert.deepEqual(result.inventario, [rewardItem]);
    assert.deepEqual(result.stats, updates.changes.stats);
});

test("una respuesta de ventas por lote aplica las recompensas una vez y conserva los campos ajenos", () => {
    const response = [{ yang: 150, updatedItems: [{ id: "old", cantidad: 1 }], missionUpdates: updates },
        { yang: 150, updatedItems: [], missionUpdates: updates }];
    const character = { ...base(), especialidad: "Corporal" };
    const result = applyCharacterActionResponse(character, response, applyShopSaleResponseToCharacter);
    assert.equal(result.yang, 180);
    assert.equal(result.especialidad, "Corporal");
    assert.deepEqual(result.inventario, [rewardItem]);
    assert.equal(result.mission_option.missionsInProgress.length, 1);
    assert.equal(applyMissionRewardUpdatesToCharacter(character, {}), character, "los contratos anteriores siguen funcionando");
});
