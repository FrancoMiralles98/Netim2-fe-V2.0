import assert from "node:assert/strict";
import test from "node:test";
import { ATTRIBUTE_ESSENCES, getAttributeEssenceWidths, sampleAttributeEssence, paintAttributeEssences } from "./attribute-essence-renderer.ts";

test("el atributo mayor tiene la esencia más gruesa y los valores empatados comparten grosor", () => {
    const values = { VIT: 100, STR: 60, INT: 30, DEX: 0 };
    const original = { ...values };
    const widths = getAttributeEssenceWidths(values);
    assert.ok(widths.VIT > widths.STR && widths.STR > widths.INT && widths.INT > widths.DEX);
    assert.deepEqual(values, original);
    const tied = getAttributeEssenceWidths({ VIT: 10, STR: 10, INT: 4, DEX: 4 });
    assert.equal(tied.VIT, tied.STR);
    assert.equal(tied.INT, tied.DEX);
    assert.ok(tied.VIT > tied.INT);
});

test("los cuatro valores iguales o vacíos mantienen esencias de grosor finito e idéntico", () => {
    for (const value of [0, 8]) {
        const widths = Object.values(getAttributeEssenceWidths({ VIT: value, STR: value, INT: value, DEX: value }));
        assert.equal(new Set(widths).size, 1);
        assert.ok(widths.every(width => Number.isFinite(width) && width > 0));
    }
});

test("las cuatro corrientes salen de la medalla y ascienden hasta sus círculos", () => {
    ATTRIBUTE_ESSENCES.forEach((_, index) => {
        assert.deepEqual(sampleAttributeEssence(index, 0, 0), { x: .5, y: .78 });
        const end = sampleAttributeEssence(index, 1, 0);
        assert.equal(end.x, (index + .5) / 4);
        assert.equal(end.y, .25);
        assert.ok(sampleAttributeEssence(index, .6, 2).y < sampleAttributeEssence(index, .4, 2).y);
    });
});

test("la textura genera partículas y trazos válidos sin modificar los atributos", () => {
    const points = [];
    let saves = 0, restores = 0;
    const ctx = {
        clearRect() {}, save() { saves++; }, restore() { restores++; },
        beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, fillRect() {},
        arc(...args) { points.push(args); },
        createRadialGradient: () => ({ addColorStop() {} }),
    };
    const values = { VIT: 3, STR: 3, INT: 9, DEX: 4 };
    const original = { ...values };
    paintAttributeEssences(ctx, 600, 440, values, .5);
    assert.ok(points.length > 400);
    assert.ok(points.every(point => point.every(Number.isFinite) && point[2] > 0));
    assert.equal(saves, restores);
    assert.deepEqual(values, original);
});
