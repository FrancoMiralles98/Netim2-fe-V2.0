import assert from "node:assert/strict";
import test from "node:test";
import { getEnchantChange } from "./enchant-change.ts";

const actions = { lowLevelMax: 40, changeRandomImplicit: { low: { idItem: 1 }, high: { idItem: 2 } }, change: { low: { idItem: 3 }, high: { idItem: 4 } }, change6_7: { idItem: 5 } };
const weapon = { sub_type_equip: "arma", lvReq: 40, randomImplicitBonus: [{}], explicitBonus: [{}], bonus6_7: [{}] };

test("implícitos usa el material correspondiente al nivel inclusive", () => {
    assert.deepEqual(getEnchantChange(weapon, "implicit", actions), { operation: "change_random_implicit", material: actions.changeRandomImplicit.low });
    assert.deepEqual(getEnchantChange({ ...weapon, lvReq: 41 }, "implicit", actions), { operation: "change_random_implicit", material: actions.changeRandomImplicit.high });
});

test("sin implícitos aleatorios o sin ser arma no se permite la acción", () => {
    assert.equal(getEnchantChange({ ...weapon, randomImplicitBonus: [] }, "implicit", actions), null);
    assert.equal(getEnchantChange({ ...weapon, sub_type_equip: "armadura" }, "implicit", actions), null);
});

test("explícitos y 6/7 conservan su operación y consumible", () => {
    assert.deepEqual(getEnchantChange(weapon, "explicit", actions), { operation: "change_explicit", material: actions.change.low });
    assert.deepEqual(getEnchantChange(weapon, "6_7", actions), { operation: "change_6_7", material: actions.change6_7 });
    assert.equal(getEnchantChange({ ...weapon, legendary: true }, "explicit", actions), null);
});
