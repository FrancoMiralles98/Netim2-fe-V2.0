import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const find = (tree, type) => {
    if (Array.isArray(tree)) return tree.flatMap(node => find(node, type));
    if (!tree?.props) return [];
    return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
};

for (const owner of ["herrero", "orfebre", "encantador", "tienda_general", "tienda_armas", "tienda_armaduras", "pescador"]) {
    test(`el botón de ${owner} abre sus misiones y solo pulsa por sus tutoriales disponibles`, () => {
        let open = false;
        const gameConfig = { missions: [{ owner: owner === "herrero" ? "encantador" : "herrero", category: "tutorial" }] };
        const character = { id: "character", reino: "jinno" };
        const jsx = (type, props) => ({ type, props });
        const exports = {};
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./NpcMissionsButton.tsx", import.meta.url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
        }).outputText, {
            exports,
            require(name) {
                if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
                if (name === "react") return { useId: () => "button-id", useState: () => [open, value => { open = value; }] };
                if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => ({ gameConfig }) };
                if (name.endsWith("NpcMissions")) return { NpcMissions: "NpcMissions" };
                if (name.endsWith("NpcMissionBadges")) return { NpcMissionBadges: "NpcMissionBadges" };
                if (name.endsWith("TutorialMissionPulse")) return { TutorialMissionPulse: "TutorialMissionPulse" };
                if (name.endsWith(".css")) return {};
                throw Error(`Unexpected import: ${name}`);
            },
        });
        const render = (disabled = false) => exports.NpcMissionsButton({ character, owner, npcName: owner, disabled });
        assert.equal(find(render(), "button")[0].props["data-mission-tutorial"], undefined);
        gameConfig.missions.push({ owner, category: "tutorial" });
        const button = find(render(), "button")[0];
        assert.equal(button.props["data-mission-tutorial"], true);
        assert.equal(find(render(), "TutorialMissionPulse").length, 1);
        assert.equal(find(render(), "NpcMissionBadges")[0].props.owner, owner);
        button.props.onClick();
        const modal = find(render(), "NpcMissions")[0];
        assert.equal(modal.props.owner, owner);
        assert.equal(modal.props.character, character);
        modal.props.onClose();
        assert.equal(find(render(), "NpcMissions").length, 0);
        gameConfig.missions.pop();
        assert.equal(find(render(), "TutorialMissionPulse").length, 0);
        assert.equal(find(render(true), "button")[0].props.disabled, true);
    });
}
