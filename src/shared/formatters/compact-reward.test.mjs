import assert from "node:assert/strict";
import test from "node:test";
import { formatCompactReward } from "./compact-reward.ts";

test("las recompensas menores a 10000 conservan el número completo", () => {
    for (const amount of [0, 270, 1000, 9999]) {
        assert.equal(formatCompactReward(amount), new Intl.NumberFormat("es-AR").format(amount));
    }
});

test("los miles muestran hasta un decimal sin exceder la recompensa real", () => {
    assert.equal(formatCompactReward(10000), "10k");
    assert.equal(formatCompactReward(12340), "12.3k");
    assert.equal(formatCompactReward(134200), "134.2k");
    assert.equal(formatCompactReward(999999), "999.9k");
    assert.equal(formatCompactReward(-12340), "-12.3k");
});

test("los millones usan kk y omiten decimales innecesarios", () => {
    assert.equal(formatCompactReward(1000000), "1kk");
    assert.equal(formatCompactReward(1234000), "1.2kk");
    assert.equal(formatCompactReward(12340000), "12.3kk");
    assert.equal(formatCompactReward(134200000), "134.2kk");
    assert.equal(formatCompactReward(-1234000), "-1.2kk");
});
