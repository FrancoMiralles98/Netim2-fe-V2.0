import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { getAboveSpotlightLayout, getLeftSpotlightLayout, getSpotlightLayout } from "./spotlight-layout.ts";

test("sitúa el consejo de bonificadores encima de su panel y dentro del ancho visible", () => {
    const target = { left: 80, top: 410, width: 330, height: 80 };
    const layout = getAboveSpotlightLayout(target, 1345);
    assert.ok(layout.top >= 12);
    assert.ok(layout.top + layout.height < target.top);
    assert.ok(layout.left >= 12);
    assert.ok(layout.left + layout.width <= 1345 - 12);
    assert.equal(getAboveSpotlightLayout({ ...target, top: 40 }, 1345), null);
});

test("ordena cuatro explicaciones a la izquierda del panel de forja sin salirse de la pantalla", () => {
    const panel = { left: 870, top: 165, width: 350, height: 390 };
    const layout = getLeftSpotlightLayout(panel, 1345, 798, 4);
    assert.equal(layout.width, 400);
    assert.ok(layout.left >= 12);
    assert.ok(layout.left + layout.width < panel.left);
    assert.ok(layout.top >= 12);
    assert.ok(layout.top + layout.height <= 798 - 12);
    assert.equal(getLeftSpotlightLayout({ ...panel, left: 200 }, 500, 700, 4), null);
    const short = getLeftSpotlightLayout(panel, 1345, 420, 4);
    assert.ok(short.top + short.height <= 420 - 12);
});

test("ubica el consejo debajo de la experiencia y lo mueve arriba cuando no hay espacio inferior", () => {
    const below = getSpotlightLayout({ left: 700, top: 30, width: 100, height: 27 }, 1300, 768, 360);
    assert.ok(below.top > below.hole.bottom);
    assert.equal(below.line.startY, below.hole.bottom);
    assert.equal(below.line.endY, below.top);
    const above = getSpotlightLayout({ left: 700, top: 700, width: 100, height: 27 }, 1300, 768, 360);
    assert.ok(above.top + 360 < above.hole.top);
    assert.equal(above.line.startY, above.hole.top);
    assert.equal(above.line.endY, above.top + 360);
});

test("mantiene el recuadro y la ventana dentro de pantallas pequeñas y de sus bordes", () => {
    for (const target of [{ left: 0, top: 0, width: 100, height: 27 }, { left: 290, top: 440, width: 100, height: 27 }]) {
        const layout = getSpotlightLayout(target, 320, 480, 360);
        assert.ok(layout.left >= 0);
        assert.ok(layout.left + layout.width <= 320);
        assert.ok(layout.top >= 0);
        assert.ok(layout.top + Math.min(360, layout.maxHeight) <= 480);
        assert.ok(layout.hole.left >= 0 && layout.hole.right <= 320);
        assert.ok(layout.hole.top >= 0 && layout.hole.bottom <= 480);
    }
});

test("el consejo se muestra una vez por intento y se puede volver a abrir sin modificar la misión", () => {
    const storage = new Map();
    const jsx = (type, props) => ({ type, props });
    const tip = { id: "experience", title: "La experiencia te da puntos" };
    const mount = storageKey => {
        let value;
        const exports = {};
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./TutorialSpotlight.tsx", import.meta.url), "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
        }).outputText, {
            exports,
            sessionStorage: { getItem: key => storage.get(key), setItem: (key, content) => storage.set(key, content) },
            require(name) {
                if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
                if (name === "react") return {
                    useState(initial) {
                        value ??= typeof initial === "function" ? initial() : initial;
                        return [value, next => { value = next; }];
                    },
                };
                if (name === "react-dom") return { createPortal: node => node };
                if (name === "./spotlight-layout") return { getSpotlightLayout };
                throw Error(`Unexpected import: ${name}`);
            },
        });
        return () => exports.TutorialSpotlight({ tip, storageKey }).props.children;
    };
    const render = mount("character:attempt:experience");
    assert.equal(typeof render()[1].type, "function");
    render()[1].props.onClose();
    assert.equal(render()[1], false);
    assert.equal(mount("character:attempt:experience")()[1], false);
    render()[0].props.onClick();
    assert.equal(typeof render()[1].type, "function");
    assert.equal(typeof mount("character:other-attempt:experience")()[1].type, "function");
});

test("el seguimiento se minimiza durante el resaltado sin desmontarlo y vuelve a abrirse al cerrarlo", () => {
    const states = [];
    let index = 0;
    const instruction = { id: "attributes", title: "Atributos", description: "Asigná un punto", targets: [], section: "perfil" };
    const definition = { title: "Conócete a ti mismo", missionId: 2, steps: [{ id: "attributes", label: "Atributos" }], hints: {},
        getInstruction: () => instruction, tips: [{ id: "experience", instructionId: "attributes", section: "perfil" }] };
    const jsx = (type, props) => ({ type, props });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./TutorialGuide.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        require(name) {
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name === "react") return {
                useMemo: factory => factory(),
                useState(initial) {
                    const current = index++;
                    if (!(current in states)) states[current] = initial;
                    return [states[current], value => { states[current] = typeof value === "function" ? value(states[current]) : value; }];
                },
            };
            if (name === "./tutorial-definitions") return { getActiveTutorial: () => ({ definition, attempt: { attemptId: "attempt" } }) };
            if (name === "./useTutorialMission") return { useTutorialMission: () => ({ state: { status: "ready", mission: { name: definition.title } } }) };
            if (name === "./useTutorialHighlight") return { useTutorialHighlight: () => null };
            if (name === "./TutorialPanel") return { TutorialPanel: "TutorialPanel" };
            if (name === "./TutorialSpotlight") return { TutorialSpotlight: "TutorialSpotlight" };
            throw Error(`Unexpected import: ${name}`);
        },
    });
    const render = () => {
        index = 0;
        const root = exports.TutorialGuide({ character: { id: "character", puntos_atributos: 3 }, activeSection: "perfil", isInFight: false, isHistoryOpen: false });
        return root.type(root.props);
    };
    const spotlights = tree => {
        if (Array.isArray(tree)) return tree.flatMap(spotlights);
        if (!tree?.props) return [];
        return [...(tree.type === "TutorialSpotlight" ? [tree] : []), ...spotlights(tree.props.children)];
    };
    assert.equal(render().props.minimized, false);
    spotlights(render())[0].props.onVisibilityChange(true);
    const collapsed = render();
    assert.equal(collapsed.props.minimized, true);
    assert.equal(spotlights(collapsed).length, 1);
    spotlights(collapsed)[0].props.onVisibilityChange(false);
    assert.equal(render().props.minimized, false);
    render().props.onToggle();
    assert.equal(render().props.minimized, true);
    assert.equal(spotlights(render()).length, 0);
});

for (const mode of ["forja", "habilidades", "habilidad sin daño", "orfebre"]) {
test(`los consejos de ${mode} aparecen uno a uno y omiten los datos que no se muestran`, () => {
    let open = true, step = 0;
    const labels = mode === "forja" ? ["Yang", "Materiales", "Éxito", "Durabilidad", "Bonificadores"] : mode === "orfebre" ? ["Ranuras del equipo", "Chances de éxito"] : ["Puntos disponibles", "Valores", "Escalado"];
    const details = labels.map((label, index) => ({ label, value: `Explicación de ${label}`, target: `field-${index}`, ...(mode === "forja" && index === 4 ? { placement: "above" } : {}), ...(mode !== "forja" && index > 0 ? { optional: true } : {}) }));
    const availableDetails = mode === "habilidad sin daño" ? details.slice(0, 1) : details;
    const tip = { title: mode, description: "Consejo", target: "panel", ...(mode === "forja" ? { placement: "left" } : {}), stepByStep: true, details };
    const frame = { left: 870, top: 165, width: 350, height: 390, viewportWidth: 1345, viewportHeight: 798,
        anchors: availableDetails.map((detail, index) => ({ target: detail.target, left: index === 4 ? 80 : 870, top: index === 4 ? 410 : 165 + index * 90, width: 350, height: 50 })) };
    const jsx = (type, props) => ({ type, props });
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./TutorialSpotlight.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports, document: { body: {} }, sessionStorage: { getItem: () => null, setItem() {} },
        require(name) {
            if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
            if (name === "react-dom") return { createPortal: node => node };
            if (name === "./spotlight-layout") return { getSpotlightLayout, getLeftSpotlightLayout, getAboveSpotlightLayout };
            if (name === "react") return {
                useEffect() {}, useId: () => "tip", useRef: () => ({ current: null }),
                useState(initial) {
                    if (initial === null) return [frame, () => {}];
                    if (initial === 360) return [360, () => {}];
                    if (initial === 0) return [step, value => { step = typeof value === "function" ? value(step) : value; }];
                    return [open, value => { open = value; }];
                },
            };
            throw Error(`Unexpected import: ${name}`);
        },
    });
    const render = () => {
        const window = exports.TutorialSpotlight({ tip, storageKey: "forge" }).props.children[1];
        return window.type(window.props);
    };
    const find = (tree, type) => {
        if (Array.isArray(tree)) return tree.flatMap(node => find(node, type));
        if (!tree?.props) return [];
        return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
    };
    for (let index = 0; index < availableDetails.length; index++) {
        const tree = render();
        assert.deepEqual(find(tree, mode === "forja" ? "h4" : "h3").map(node => node.props.children), [availableDetails[index].label]);
        if (mode !== "forja") assert.equal(find(tree, "dl").length, 0);
        assert.equal(open, true);
        const next = find(tree, "button").find(button => button.props.children === (index < availableDetails.length - 1 ? "Siguiente" : "Entendido"));
        assert.ok(next);
        next.props.onClick();
    }
    assert.equal(open, false);
});
}
