import assert from "node:assert/strict";
import test from "node:test";
import { buildMobPaths, orderMobPathNodes, getMobRouteLayout, getNetimRouteLayout } from "./mob-path-layout.ts";

test("usa ambos espacios interiores de cada S para Netims sin cambiar el camino", () => {
    const route = getMobRouteLayout(3);
    assert.deepEqual(getNetimRouteLayout(4).positions, [
        { x: .55, y: 200 }, { x: .3, y: 475 },
        { x: .55, y: 800 }, { x: .3, y: 1075 },
    ]);
    assert.equal(getNetimRouteLayout(0).positions.length, 0);
    assert.deepEqual(getMobRouteLayout(3), route);
    const netim = getNetimRouteLayout(1).positions[0];
    assert.ok(!route.positions.some(position => position.x === netim.x && position.y === netim.y));
    assert.ok(getNetimRouteLayout(4).height >= 1075 + 220);
    assert.deepEqual(getNetimRouteLayout(1).positions, getNetimRouteLayout(4).positions.slice(0, 1));
});

test("reserva la curva completa y continúa debajo cuando hay más mobs", () => {
    const { positions, height } = getMobRouteLayout(8);
    assert.deepEqual(positions.slice(0, 5), [
        { x: 0, y: 0 }, { x: .56, y: 0 },
        { x: .94, y: 170 }, { x: .3, y: 260 }, { x: 0, y: 390 },
    ]);
    assert.deepEqual(positions[5], { x: 0, y: 600 });
    assert.ok(height >= positions.at(-1).y + 220);
    const nodes = positions.map((position, index) => ({ id: String(index), x: position.x * 650 + 100, y: position.y + 120, available: index < 3 }));
    const { paths } = buildMobPaths(nodes, 850, "sequence");
    assert.deepEqual(paths.map(path => path.id), nodes.map(node => node.id));
    assert.ok(paths[4].d.startsWith(`M${nodes[3].x},${nodes[3].y} `), "vuelve del centro inferior hacia el extremo izquierdo");
    assert.ok(paths.every(path => !/NaN|Infinity/.test(path.d)));
    assert.equal(getMobRouteLayout(1).positions.length, 5);
    assert.equal(getMobRouteLayout(0).positions.length, 0);
});

test("recorre filas en zigzag sin modificar el orden del catálogo", () => {
    const nodes = [
        { id: "1", x: 100, y: 120, available: true },
        { id: "2", x: 300, y: 120, available: false },
        { id: "3", x: 100, y: 340, available: false },
        { id: "4", x: 300, y: 340, available: true },
    ];
    const before = structuredClone(nodes);
    assert.deepEqual(orderMobPathNodes(nodes).map(node => node.id), ["1", "2", "4", "3"]);
    const { paths } = buildMobPaths(nodes, 420);
    assert.equal(paths.length, nodes.length);
    assert.equal(paths.find(path => path.id === "2").available, false);
    assert.equal(paths.find(path => path.id === "4").available, true);
    assert.match(paths[2].d, /^M300,120 /, "la siguiente fila comienza desde la columna del extremo");
    assert.deepEqual(nodes, before);
});

test("la cantidad de mobs no mueve las paradas ni modifica el camino ya dibujado", () => {
    const baseline = getMobRouteLayout(1);
    const pathsFor = count => buildMobPaths(getMobRouteLayout(count).positions.map((position, index) => ({
        id: String(index), x: 100 + position.x * 650, y: 120 + position.y, available: index < count,
    })), 850, "sequence").paths;
    const baselinePaths = pathsFor(1);
    for (let count = 1; count <= 5; count++) {
        assert.deepEqual(getMobRouteLayout(count), baseline);
        const paths = pathsFor(count);
        assert.deepEqual(paths.map(path => path.d), baselinePaths.map(path => path.d));
        assert.equal(paths.filter(path => path.available).length, count);
    }
    assert.deepEqual(pathsFor(6).slice(0, 5).map(path => path.d), baselinePaths.map(path => path.d), "agregar otra curva no altera la anterior");
    for (let count = 1; count <= 18; count++) {
        const { positions, height } = getMobRouteLayout(count);
        assert.ok(positions.length >= count);
        assert.ok(positions.every(position => position.x >= 0 && position.x <= 1 && position.y + 220 <= height));
        assert.equal(new Set(positions.map(position => `${position.x}:${position.y}`)).size, positions.length);
    }
});

test("incluye un tramo de entrada incluso cuando solo hay un mob", () => {
    const { origin, paths } = buildMobPaths([{ id: "dog", x: 100, y: 120, available: true }], 400);
    assert.ok(origin.x >= 12 && origin.y >= 18);
    assert.equal(paths.length, 1);
    assert.ok(paths[0].d.endsWith("100,120"));
    assert.equal(paths[0].markers.length, 3);
    assert.ok(paths[0].markers.every(marker => Number.isFinite(marker.x) && Number.isFinite(marker.y)));
});

test("recalcula el recorrido al pasar a una sola columna y conserva los bloqueos", () => {
    const nodes = [
        { id: "1", x: 80, y: 100, available: true },
        { id: "2", x: 80, y: 300, available: false },
        { id: "3", x: 80, y: 500, available: false },
    ];
    const { paths } = buildMobPaths(nodes, 160);
    assert.deepEqual(paths.map(path => path.id), ["1", "2", "3"]);
    assert.deepEqual(paths.map(path => path.available), [true, false, false]);
    assert.ok(paths.every(path => !/NaN|Infinity/.test(path.d)));
    assert.ok(paths.every(path => path.markers.every(marker => marker.x >= 0 && marker.x <= 160)));
    assert.deepEqual(buildMobPaths([], 160), { origin: null, paths: [] });
});
