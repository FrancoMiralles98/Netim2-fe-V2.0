import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { ATTRIBUTE_ESSENCES } from "../../shared/animations/capitan-animations/attribute-essence-renderer.ts";

test("reutiliza los círculos del Perfil y sus valores totales con la medalla del personaje", () => {
    const jsx = (type, props) => ({ type, props });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./CapitanAttributeReset.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        require(name) {
            if (name === "react") return { useState: initial => [initial, () => {}] };
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => ({ gameConfig: null }) };
            if (name.endsWith("useAttributeReset")) return { useAttributeReset: () => ({ selection: null, isPending: false, select() {} }) };
            if (name.endsWith("AttributeResetModal")) return { AttributeResetModal: "AttributeResetModal" };
            if (name.endsWith("StatCircle")) return { StatCircle: "StatCircle" };
            if (name.endsWith("AttributeEssenceThreads")) return { AttributeEssenceThreads: "AttributeEssenceThreads" };
            if (name.endsWith("attribute-essence-renderer")) return { ATTRIBUTE_ESSENCES };
            if (name.endsWith(".css")) return {};
            throw Error(`Unexpected import: ${name}`);
        },
    });
    const character = { raza: "chaman", genero: "masculino", atributos: {
        VIT: { lvPoints: 2, bonusPoints: 4 }, STR: { lvPoints: 3, bonusPoints: 3 },
        INT: { lvPoints: 10, bonusPoints: 5 }, DEX: { lvPoints: 1, bonusPoints: 0 },
    } };
    const find = (tree, type) => {
        if (Array.isArray(tree)) return tree.flatMap(node => find(node, type));
        if (!tree?.props) return [];
        return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
    };
    const tree = exports.CapitanAttributeReset({ character });
    const circles = find(tree, "StatCircle");
    assert.equal(circles.length, 4);
    assert.ok(circles.every(circle => circle.props.onIncrease === undefined && !circle.props.showAvailablePointIcon));
    assert.deepEqual(circles.map(circle => circle.props.byLevel + circle.props.byBonifications), [6, 6, 15, 1]);
    const values = find(tree, "AttributeEssenceThreads")[0].props.values;
    assert.deepEqual(JSON.parse(JSON.stringify(values)), { VIT: 6, STR: 6, INT: 15, DEX: 1 });
    assert.equal(find(tree, "img")[0].props.src, "/game/chaman-masculino.png");
});
