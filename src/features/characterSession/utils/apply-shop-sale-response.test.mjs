import assert from "node:assert/strict";
import test from "node:test";
import { applyShopSaleResponseToCharacter } from "./apply-shop-sale-response.ts";

test("aplica varias ventas juntas y usa el saldo final una sola vez", () => {
    const character = { id: "character", yang: 100, inventario: [
        { id: "sword", type: "equip" },
        { id: "potion", type: "utility", cantidad: 10 },
        { id: "material", type: "utility", cantidad: 1 },
        { id: "untouched", type: "utility", cantidad: 5 },
    ] };
    const response = [
        { itemId: "potion", totalPrice: 30, yang: 250, updatedItems: [{ id: "potion", cantidad: 7 }] },
        { itemId: "sword", totalPrice: 100, yang: 250, updatedItems: [{ id: "sword" }] },
        { itemId: "material", totalPrice: 20, yang: 250, updatedItems: [{ id: "material", cantidad: 0 }] },
    ];
    const before = structuredClone({ character, response });
    assert.deepEqual(applyShopSaleResponseToCharacter(character, response), {
        ...character, yang: 250, inventario: [
            { id: "potion", type: "utility", cantidad: 7 }, { id: "untouched", type: "utility", cantidad: 5 },
        ],
    });
    assert.deepEqual({ character, response }, before);
});

test("admite una sola venta en un array y conserva el personaje si la respuesta está vacía", () => {
    const character = { yang: 0, inventario: [{ id: "item", type: "utility", cantidad: 2 }] };
    assert.deepEqual(applyShopSaleResponseToCharacter(character, [
        { yang: 10, updatedItems: [{ id: "item", cantidad: 1 }] },
    ]), { yang: 10, inventario: [{ id: "item", type: "utility", cantidad: 1 }] });
    assert.equal(applyShopSaleResponseToCharacter(character, []), character);
});
