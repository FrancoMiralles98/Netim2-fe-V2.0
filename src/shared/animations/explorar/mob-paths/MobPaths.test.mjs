import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { buildMobPaths } from "./mob-path-layout.ts";

test("dibuja caminos activos y apagados después de conectar el ref del padre y los recalcula al redimensionar", () => {
    const exports = {}, frames = new Map(), effects = [], layoutEffects = [], observers = [], listeners = new Set();
    let state = null, initialized = false, nextFrame = 0;
    const containerRef = { current: null };
    const anchors = [
        { dataset: { mobPathAnchor: "1" }, getBoundingClientRect: () => ({ left: 50, top: 100, width: 100, height: 60 }) },
        { dataset: { mobPathAnchor: "2" }, getBoundingClientRect: () => ({ left: 450, top: 250, width: 100, height: 60 }) },
        { dataset: { mobPathAnchor: "3" }, getBoundingClientRect: () => ({ left: 50, top: 400, width: 100, height: 60 }) },
    ];
    let width = 600;
    const container = {
        querySelectorAll: () => anchors,
        getBoundingClientRect: () => ({ left: 0, top: 0, width, height: 500 }),
        addEventListener: type => listeners.add(`container:${type}`),
        removeEventListener: type => listeners.delete(`container:${type}`),
    };
    const jsx = (type, props, key) => ({ type, props, key });
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./MobPaths.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; },
        cancelAnimationFrame: id => frames.delete(id),
        ResizeObserver: class {
            constructor(callback) { this.callback = callback; observers.push(this); }
            observe() {}
            disconnect() { this.disconnected = true; }
        },
        window: { addEventListener: type => listeners.add(type), removeEventListener: type => listeners.delete(type) },
        require(name) {
            if (name === "react") return {
                useId: () => "gradient",
                useState: () => [state, value => { state = typeof value === "function" ? value(state) : value; }],
                useEffect: callback => { if (!initialized) effects.push(callback); },
                useLayoutEffect: callback => { if (!initialized) layoutEffects.push(callback); },
            };
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name === "./mob-path-layout") return { buildMobPaths };
            if (name.endsWith(".css")) return {};
            throw Error(`Unexpected import: ${name}`);
        },
    });
    const nodes = [{ id: "1", available: true }, { id: "2", available: true }, { id: "3", available: false }];
    const render = () => exports.MobPaths({ containerRef, nodes, order: "sequence" });
    assert.equal(render(), null);
    // Los efectos de layout del hijo se ejecutan antes de conectar el ref del padre.
    layoutEffects.forEach(effect => effect());
    containerRef.current = container;
    const cleanups = effects.map(effect => effect()); initialized = true;
    const flush = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); };
    flush();
    const svg = render();
    assert.ok(svg, "la medición debe iniciarse después de montar el contenedor");
    assert.equal(svg.type, "svg");
    assert.equal(svg.props.width, 600);
    const paths = svg.props.children[1];
    assert.equal(paths.length, 2, "solo dibuja conexiones entre mobs, sin tramo de entrada");
    assert.equal(paths[0].key, "2");
    assert.equal(svg.props.children.length, 2, "no dibuja el círculo de origen");
    assert.equal(paths[0].props.className, "explore-mob-path is-available");
    assert.equal(paths[1].props.className, "explore-mob-path is-locked");
    assert.ok(paths[0].props.children[1].props.d.startsWith("M100,130 "), "sale del centro de la elipse del primer mob");
    assert.ok(paths[1].props.children[1].props.d.endsWith("100,430"), "termina en el centro de la elipse del siguiente mob");
    assert.ok(paths.every(path => path.props.children[1].props.d.startsWith("M")));
    nodes[2].available = true;
    assert.equal(render().props.children[1][1].props.className, "explore-mob-path is-available", "el progreso ilumina el tramo sin esperar otra medición");
    nodes[1].available = false;
    assert.equal(render().props.children[1][0].props.className, "explore-mob-path is-locked", "los tramos bloqueados permanecen apagados");
    width = 800;
    observers[0].callback(); flush();
    assert.equal(render().props.width, 800);
    cleanups.forEach(cleanup => cleanup?.());
    assert.equal(observers[0].disconnected, true);
    assert.equal(listeners.size, 0);
    assert.equal(frames.size, 0);
});
