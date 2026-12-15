import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";

const exports = {};
runInNewContext(ts.transpileModule(readFileSync(new URL("./item-level-celebration.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports });
const { getItemLevelCelebration } = exports;

test("la intensidad cambia en 41 y 71; el pulso dorado comienza en 71", () => {
    for (const value of [1, 40]) {
        const effect = getItemLevelCelebration(value);
        assert.equal(effect.sparks, 7); assert.equal(effect.glints, 0); assert.equal(effect.pulse, false);
    }
    for (const value of [41, 70]) {
        const effect = getItemLevelCelebration(value);
        assert.equal(effect.glints, 6); assert.equal(effect.pulse, false);
    }
    for (const value of [71, 100]) {
        const effect = getItemLevelCelebration(value);
        assert.equal(effect.sparks, 28); assert.equal(effect.glints, 12); assert.equal(effect.pulse, true);
    }
    for (const value of [0, -1, NaN, Infinity]) {
        const effect = getItemLevelCelebration(value);
        assert.equal(effect.sparks + effect.glints, 0); assert.equal(effect.pulse, false);
    }
});
