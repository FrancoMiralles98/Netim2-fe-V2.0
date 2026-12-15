import assert from "node:assert/strict";
import test from "node:test";
import { getEnchantBonusReveal } from "./enchant-bonus-reveal.ts";

const bonus = { bonusRef: "hp", bonusValue: 700, category: { type: "generic", tier: 3 } };
const equipment = (explicitBonus = [], bonus6_7 = []) => ({ id: "equipment-1", explicitBonus, bonus6_7 });
const response = (operation, item, outcome = "success") => ({ operation, item, outcome });

test("cambiar implícitos aleatorios revela únicamente ese grupo, incluso con rolls iguales", () => {
    const previous = { ...equipment([bonus], [bonus]), randomImplicitBonus: [bonus, bonus] };
    const result = response("change_random_implicit", structuredClone(previous));
    assert.deepEqual(getEnchantBonusReveal(previous, result, 10), {
        id: 10, itemId: "equipment-1", group: "implicit", indices: [0, 1],
    });
    assert.equal(getEnchantBonusReveal(previous, response("change_random_implicit", { ...previous, randomImplicitBonus: [] }), 11), null);
});

test("un fallo de adición no revela bonus ni deja un evento pendiente", () => {
    const item = equipment([bonus]);
    assert.equal(getEnchantBonusReveal(item, response("add_explicit", item, "failed"), 1), null);
});

test("añadir conserva las filas anteriores y revela solo la fila nueva", () => {
    const previous = equipment([bonus]);
    const result = response("add_explicit", equipment([bonus, bonus]));
    const snapshot = structuredClone({ previous, result });
    assert.deepEqual(getEnchantBonusReveal(previous, result, 7), {
        id: 7, itemId: "equipment-1", group: "explicit", indices: [1],
    });
    assert.deepEqual({ previous, result }, snapshot);
});

test("un resultado que incorpora dos bonus revela ambas filas", () => {
    const result = response("add_explicit", equipment([bonus, bonus]));
    assert.deepEqual(getEnchantBonusReveal(equipment(), result, 2).indices, [0, 1]);
});

test("el quinto bonus se revela en la quinta fila", () => {
    const previous = equipment(Array(4).fill(bonus));
    const result = response("add_fifth", equipment(Array(5).fill(bonus)));
    assert.deepEqual(getEnchantBonusReveal(previous, result, 3).indices, [4]);
});

test("cambiar revela todos los resultados aunque los rolls sean idénticos", () => {
    const previous = equipment([bonus, bonus, bonus]);
    const result = response("change_explicit", structuredClone(previous));
    assert.deepEqual(getEnchantBonusReveal(previous, result, 4).indices, [0, 1, 2]);
});

test("añadir 6/7 selecciona solo la fila nueva de ese grupo", () => {
    const previous = equipment([bonus], [bonus]);
    const result = response("add_6_7", equipment([bonus], [bonus, bonus]));
    assert.deepEqual(getEnchantBonusReveal(previous, result, 5), {
        id: 5, itemId: "equipment-1", group: "6_7", indices: [1],
    });
});

test("cambiar 6/7 no anima las filas de explícitos", () => {
    const previous = equipment([bonus, bonus, bonus], [bonus, bonus]);
    const result = response("change_6_7", structuredClone(previous));
    assert.deepEqual(getEnchantBonusReveal(previous, result, 6), {
        id: 6, itemId: "equipment-1", group: "6_7", indices: [0, 1],
    });
});

test("sin filas nuevas no se crea un evento que pueda bloquear la interfaz", () => {
    const previous = equipment([bonus]);
    assert.equal(getEnchantBonusReveal(previous, response("add_explicit", structuredClone(previous)), 8), null);
    assert.equal(getEnchantBonusReveal(previous, response("change_explicit", equipment()), 9), null);
});
