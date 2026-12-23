import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { getMobRouteLayout, getNetimRouteLayout } from "../../shared/animations/explorar/mob-paths/mob-path-layout.ts";

test("ilumina el último mob habilitado sin cambiar al abrir detalles y avanza con el progreso", () => {
    const states = [], exports = {};
    let index = 0;
    const jsx = (type, props) => ({ type, props });
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./ExploreZone.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require(name) {
        if (name === "react") return {
            useState(initial) { const slot = index++; if (!(slot in states)) states[slot] = initial; return [states[slot], value => { states[slot] = value; }]; },
            useRef: () => ({ current: null }), useMemo: callback => callback(),
        };
        if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
        if (name.endsWith("mob-path-layout")) return { getMobRouteLayout, getNetimRouteLayout };
        return Object.fromEntries(["ZoneMobCard", "ZoneNetimCard", "MobInfoModal", "MobPaths", "MobPathBeacon"].map(type => [type, type]));
    } });
    const props = { name: "Zona", mobs: [
        { idMob: 9, enemie_type: "netim" }, { idMob: 1, enemie_type: "mob" },
        { idMob: 8, enemie_type: "netim" }, { idMob: 2, enemie_type: "mob" }, { idMob: 3, enemie_type: "mob" },
    ], availability: { 1: true, 2: true, 3: false, 9: true, 8: false }, onBack() {}, onFight: async () => true, isStartingFight: false };
    const render = () => { index = 0; return exports.ExploreZone(props); };
    const find = (tree, type) => Array.isArray(tree) ? tree.flatMap(node => find(node, type)) : !tree?.props ? []
        : [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
    const active = () => find(render(), "ZoneMobCard").filter(card => card.props.selected).map(card => card.props.mob.idMob);
    assert.deepEqual(active(), [2]);
    assert.deepEqual(find(render(), "ZoneMobCard").map(card => card.props.mob.idMob), [1, 2, 3]);
    assert.deepEqual(find(render(), "ZoneNetimCard").map(card => card.props.netim.idMob), [9, 8]);
    assert.deepEqual(Array.from(find(render(), "MobPaths")[0].props.nodes.filter(node => node.available), node => node.id), ["1", "2"], "los Netims no ocupan posiciones ni segmentos del recorrido");
    find(render(), "ZoneMobCard")[0].props.onOpen();
    assert.deepEqual(active(), [2]);
    find(render(), "ZoneNetimCard")[0].props.onOpen();
    assert.equal(find(render(), "MobInfoModal")[0].props.mob.idMob, 9);
    assert.deepEqual(active(), [2], "abrir un Netim no cambia la selección del recorrido");
    find(render(), "MobInfoModal")[0].props.onClose();
    find(render(), "ZoneMobCard")[1].props.onOpen();
    assert.equal(find(render(), "MobInfoModal")[0].props.mob.idMob, 2);
    find(render(), "MobInfoModal")[0].props.onClose();
    assert.equal(find(render(), "MobInfoModal").length, 0);
    assert.deepEqual(active(), [2]);
    props.availability[3] = true;
    assert.deepEqual(active(), [3]);
    props.availability = { 1: false, 2: false, 3: false, 9: true, 8: false };
    assert.deepEqual(active(), []);
    props.mobs = [{ idMob: 9, enemie_type: "netim" }];
    assert.equal(find(render(), "ZoneMobCard").length, 0);
    assert.equal(find(render(), "ZoneNetimCard").length, 1);
    assert.equal(find(render(), "MobPaths").length, 0);
});
