import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

test("espera a la imagen y a la base visible, aterriza una vez y no repite al volver a hacer scroll", () => {
    const exports = {}, refs = [], effects = [], observers = [];
    const baseRef = { current: {} };
    let phase = "waiting", cursor = 0, landings = 0;
    const jsx = (type, props) => ({ type, props });
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./NetimArrival.tsx", import.meta.url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports,
        IntersectionObserver: class {
            constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
            observe(target) { this.target = target; }
            disconnect() { this.disconnected = true; }
        },
        require(name) {
            if (name === "react") return {
                useState: () => [phase, value => { phase = value; }],
                useRef: value => refs[cursor++] ??= { current: value },
                useEffect: callback => effects.push(callback),
            };
            if (name === "react/jsx-runtime") return { jsx };
            if (name.endsWith(".css")) return {};
            throw Error(`Unexpected import: ${name}`);
        },
    });
    const render = ready => {
        cursor = 0;
        const result = exports.NetimArrival({ baseRef, ready, onLanded: () => landings++, children: "stone" });
        effects.splice(0).forEach(effect => effect());
        return result;
    };
    assert.equal(render(false).props["data-phase"], "waiting");
    assert.equal(observers.length, 0);
    render(true);
    const observer = observers[0];
    assert.equal(observer.target, baseRef.current);
    observer.callback([{ isIntersecting: true, intersectionRatio: .05 }]);
    assert.equal(phase, "waiting");
    observer.callback([{ isIntersecting: true, intersectionRatio: .6 }]);
    assert.equal(phase, "falling");
    assert.equal(observer.disconnected, true);
    assert.equal(landings, 0);
    const falling = render(true);
    const target = {};
    const finish = { target, currentTarget: target, animationName: "netim-arrival-fall" };
    falling.props.onAnimationEnd({ ...finish, target: {} });
    assert.equal(landings, 0);
    falling.props.onAnimationEnd(finish);
    falling.props.onAnimationEnd(finish);
    assert.equal(landings, 1);
    assert.equal(render(true).props["data-phase"], "landed");
    observer.callback([{ isIntersecting: false, intersectionRatio: 0 }]);
    observer.callback([{ isIntersecting: true, intersectionRatio: 1 }]);
    assert.equal(phase, "landed");
    assert.equal(observers.length, 1);
});
