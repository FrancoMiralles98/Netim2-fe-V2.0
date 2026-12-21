import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const setup = (failPreview = false) => {
    const states = [], requests = [], selected = [], errors = [];
    let index = 0;
    const jsx = (type, props) => ({ type, props });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./SpecialitySelection.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        require(name) {
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name === "react") return { useState(initial) {
                const current = index++; if (!(current in states)) states[current] = initial;
                return [states[current], value => { states[current] = typeof value === "function" ? value(states[current]) : value; }];
            } };
            if (name.endsWith("useCharacterSession")) return { useCharacterSession: () => ({ gameConfig: { character: { idSkillsSpeciality: [] } } }) };
            if (name.endsWith("useModal")) return { useModal: () => ({ showErrorModal: error => errors.push(error) }) };
            if (name.endsWith("useSpecialityActions")) return { useSpecialityActions: () => ({ selectSpeciality: value => selected.push(value), isPending: false }) };
            if (name.endsWith("skills.constants")) return { MIN_SPECIALITY_LEVEL: 3 };
            if (name.endsWith("specialities.config")) return {
                SPECIALITIES_BY_RACE: { guerrero: [{ icon: "corporal", name: "Corporal" }, { icon: "mental", name: "Mental" }] },
                SPECIALITY_BUTTON_IMAGES: { corporal: "corporal.png", mental: "mental.png" },
            };
            if (name.endsWith("character-skills.services")) return { getCharacterSpecialitySkillsRequest: async (id, body) => {
                requests.push({ id, speciality: body.speciality });
                if (failPreview) throw Error("preview failed");
                return { skills: [{ id: 1 }], stats: { bonus: { daño: { daño_critico: 100 } } } };
            } };
            if (name.endsWith("resolve-critical-damage-multiplier")) return { resolveCriticalDamageMultiplier: () => 1 };
            const component = name.split("/").at(-1);
            return { [component]: component };
        },
    });
    const character = { id: "character", lv: 3, raza: "guerrero", reino: "jinno", puntos_habilidad: 2, stats: { bonus: { daño: { daño_critico: 100 } } } };
    return { requests, selected, errors, render() { index = 0; return exports.SpecialitySelection({ character }); } };
};
const find = (tree, predicate) => {
    if (Array.isArray(tree)) return tree.flatMap(node => find(node, predicate));
    if (!tree?.props) return [];
    return [...(predicate(tree) ? [tree] : []), ...find(tree.props.children, predicate)];
};
const control = (tree, target) => find(tree, node => node.props["data-tutorial-target"] === target)[0];
const flush = () => new Promise(resolve => setImmediate(resolve));

test("guía la vista previa y permite comparar y elegir la especialidad preferida sin elegir automáticamente", async () => {
    const state = setup();
    assert.equal(control(state.render(), "speciality-choose"), undefined);
    control(state.render(), "speciality-preview").props.onClick(); await flush();
    const preview = state.render();
    assert.equal(preview.type, "SpecialitySkillsPreview");
    assert.equal(preview.props.speciality, "corporal");
    assert.equal(preview.props.character, undefined);
    assert.equal(state.selected.length, 0);
    preview.props.onBack();
    assert.ok(control(state.render(), "speciality-choose"));
    find(state.render(), node => node.type === "button" && node.props["aria-label"] === "Mental")[0].props.onClick();
    assert.equal(control(state.render(), "speciality-choose"), undefined);
    control(state.render(), "speciality-preview").props.onClick(); await flush();
    assert.equal(state.render().props.speciality, "mental");
    state.render().props.onBack();
    control(state.render(), "speciality-choose").props.onClick();
    assert.deepEqual(state.requests.map(request => request.speciality), ["corporal", "mental"]);
    assert.deepEqual(state.selected, ["mental"]);
});

test("un fallo de la vista previa permite reintentar sin marcarla como revisada ni elegir especialidad", async () => {
    const state = setup(true);
    control(state.render(), "speciality-preview").props.onClick(); await flush();
    assert.equal(state.errors.length, 1);
    assert.equal(state.selected.length, 0);
    assert.equal(control(state.render(), "speciality-choose"), undefined);
    assert.equal(control(state.render(), "speciality-preview").props.disabled, false);
});
