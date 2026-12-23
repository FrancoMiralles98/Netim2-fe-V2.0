import assert from "node:assert/strict";
import test from "node:test";
import { filterDiscoveredMobs } from "./explore-discovery.ts";

test("muestra mobs y netims hasta el descubrimiento de la zona más uno", () => {
    const mobs = [
        { id: 1, discovery: 1, enemie_type: "mob" },
        { id: 18, discovery: 2, enemie_type: "netim" },
        { id: 3, discovery: 10, enemie_type: "mob" },
        { id: 19, discovery: 11, enemie_type: "netim" },
        { id: 5, discovery: 12, enemie_type: "mob" },
    ];
    assert.deepEqual(filterDiscoveredMobs(mobs, 0).map(mob => mob.id), [1]);
    assert.deepEqual(filterDiscoveredMobs(mobs, 10).map(mob => mob.id), [1, 18, 3, 19]);
    assert.equal(mobs.length, 5);
    assert.deepEqual(filterDiscoveredMobs(mobs, 1).map(mob => mob.id), [1, 18]);
});

test("no revela enemigos sin un punto de descubrimiento válido", () => {
    assert.deepEqual(filterDiscoveredMobs([{ discovery: undefined }, { discovery: NaN }, { discovery: -1 }], 10), []);
    assert.deepEqual(filterDiscoveredMobs([{ discovery: 1 }, { discovery: 2 }], NaN), [{ discovery: 1 }]);
});
