import assert from "node:assert/strict";
import test from "node:test";
import { getSkillHitTimes } from "./skill-hit-timings.ts";

test("los porcentajes se calculan sobre la duración completa", () => {
    assert.deepEqual(getSkillHitTimes(1500, 3, [50, 60, 100]), [750, 900, 1500]);
    assert.deepEqual(getSkillHitTimes(2000, 3, [50, 60, 100]), [1000, 1200, 2000]);
});

test("sin porcentajes se empieza al final y se conserva el intervalo habitual", () => {
    assert.deepEqual(getSkillHitTimes(1500, 3), [1500, 1950, 2400]);
    assert.deepEqual(getSkillHitTimes(1500, 3, []), [1500, 1950, 2400]);
});

test("golpes sobrantes empiezan al final sin acumularse con otro golpe final", () => {
    assert.deepEqual(getSkillHitTimes(1500, 3, [50]), [750, 1500, 1950]);
    assert.deepEqual(getSkillHitTimes(1500, 3, [100]), [1500, 1950, 2400]);
});

test("porcentajes repetidos son simultáneos y los sobrantes se ignoran", () => {
    assert.deepEqual(getSkillHitTimes(1500, 3, [50, 50, 100, 100]), [750, 750, 1500]);
    assert.deepEqual(getSkillHitTimes(1500, 0, [50]), []);
});

test("configuración inválida nunca invierte los snapshots del backend", () => {
    assert.deepEqual(getSkillHitTimes(1000, 3, [80, 20, 100]), [800, 800, 1000]);
    assert.deepEqual(getSkillHitTimes(1000, 3, [-10, 200, NaN]), [10, 1000, 1450]);
});
