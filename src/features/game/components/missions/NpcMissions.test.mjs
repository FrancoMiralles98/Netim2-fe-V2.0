import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const setup = () => {
    const states = [], owners = [];
    let index = 0;
    const mission = { id: 12, owner: "herrero", status: "available", name: "Un favor del herrero", description: "Descripción completa", steps: [], rewards: [] };
    const hook = {
        state: { status: "ready", missions: [mission] }, isClaiming: false, retry() {},
        async accept() { hook.state = { status: "ready", missions: [] }; },
    };
    const jsx = (type, props) => ({ type, props });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./NpcMissions.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        require(name) {
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name === "react") return {
                useId: () => "missions-heading", useCallback: value => value,
                useState(initial) { const current = index++; if (!(current in states)) states[current] = initial; return [states[current], value => { states[current] = value; }]; },
            };
            if (name.endsWith("useCharacterMissions")) return { useCharacterMissions: (id, owner) => { owners.push({ id, owner }); return hook; } };
            if (name === "./mission-theme") return { missionAccentClasses: { jinno: "kingdom" } };
            const component = name.slice(2);
            return { [component]: component };
        },
    });
    const close = () => {};
    return {
        hook, mission, owners, close,
        render(modal = true) {
            index = 0;
            return exports.NpcMissions({ character: { id: "character", reino: "jinno" }, owner: "herrero", npcName: "El Herrero", onClose: modal ? close : undefined });
        },
    };
};
const find = (tree, predicate) => {
    if (Array.isArray(tree)) return tree.flatMap(node => find(node, predicate));
    if (!tree?.props) return [];
    return [...(predicate(tree) ? [tree] : []), ...find(tree.props.children, predicate)];
};

test("abre la descripción completa en el mismo modal y permite volver a la lista", async () => {
    const state = setup();
    const list = state.render();
    assert.equal(list.type, "NpcMissionModalFrame");
    assert.equal(list.props.onClose, state.close);
    assert.deepEqual(state.owners[0], { id: "character", owner: "herrero" });
    find(list, node => node.type === "MissionCard")[0].props.onSelect();
    const detail = state.render();
    assert.equal(detail.type, "NpcMissionModalFrame");
    assert.equal(find(detail, node => node.type === "MissionDetail")[0].props.mission, state.mission);
    const back = find(detail, node => node.type === "button")[0];
    back.props.onClick();
    assert.equal(find(state.render(), node => node.type === "MissionCard").length, 1);
    find(state.render(), node => node.type === "MissionCard")[0].props.onSelect();
    await find(state.render(), node => node.type === "MissionDetail")[0].props.accept(state.mission);
    assert.equal(find(state.render(), node => node.type === "MissionDetail").length, 0);
    assert.equal(find(state.render(), node => node.type === "MissionCard").length, 0);
});

test("bloquea volver y cerrar durante la aceptación y conserva el modo embebido del Capitán", () => {
    const state = setup();
    find(state.render(), node => node.type === "MissionCard")[0].props.onSelect();
    state.hook.isClaiming = true;
    const detail = state.render();
    assert.equal(detail.props.isPending, true);
    assert.equal(find(detail, node => node.type === "button")[0].props.disabled, true);
    const embedded = state.render(false);
    assert.equal(find(embedded, node => node.type === "NpcMissionModal").length, 1);
    assert.equal(find(embedded, node => node.type === "NpcMissionModalFrame").length, 0);
});
