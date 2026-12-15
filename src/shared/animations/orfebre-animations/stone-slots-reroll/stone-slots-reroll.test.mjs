import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url)), cache = new Map();
function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const exports = {}; cache.set(filename,exports);
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename,"utf8"), { compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022} }).outputText,
        { exports, require: name => load(path.resolve(path.dirname(filename), name+".ts")) });
    return exports;
}
const { getSlotRerollPhase, getSlotRerollWaitStart, SLOT_REROLL } = load(path.join(directory,"stone-slots-reroll-timeline.ts"));

test("una respuesta rápida espera 2,5 segundos completos en la fase de colores", () => {
    const wait = getSlotRerollWaitStart(3), finish = wait+SLOT_REROLL.minWait;
    assert.equal(getSlotRerollPhase(.2,3,1,.1).type,"retract");
    assert.equal(getSlotRerollPhase(.8,3,1,.1).type,"reveal");
    assert.equal(getSlotRerollPhase(wait,3,1,.1).type,"wait");
    assert.equal(getSlotRerollPhase(finish-.001,3,1,.1).type,"wait");
    assert.equal(getSlotRerollPhase(finish,3,1,.1).type,"break");
});

test("una respuesta tardía inicia la resolución al llegar sin añadir otra espera", () => {
    assert.equal(getSlotRerollPhase(20,3,null,null).type,"wait");
    assert.equal(getSlotRerollPhase(20,3,1,20).type,"break");
});

test("rompe los hilos sobrantes uno por uno, admite cero y conserva los confirmados", () => {
    const begin = getSlotRerollWaitStart(3)+SLOT_REROLL.minWait;
    for (const result of [0,1,2,3]) {
        for (let step=0;step<3-result;step++) {
            const phase = getSlotRerollPhase(begin+step*SLOT_REROLL.breakDuration+.01,3,result,.1);
            assert.equal(phase.type,"break"); assert.equal(phase.index,2-step);
        }
        const end = begin+(3-result)*SLOT_REROLL.breakDuration;
        assert.equal(getSlotRerollPhase(end+.01,3,result,.1).type,"celebrate");
        assert.equal(getSlotRerollPhase(end+SLOT_REROLL.celebrate+.01,3,result,.1).type,"done");
    }
});

test("el renderer termina todos los resultados y no acumula destellos en la espera", () => {
    const {createSlotRerollVisuals,paintSlotReroll} = load(path.join(directory,"stone-slots-reroll-renderer.ts"));
    const ctx = new Proxy({}, {get: (obj,key) => key === "createRadialGradient" ? () => ({addColorStop(){}}) : obj[key] ?? (()=>{}), set: (obj,key,value) => (obj[key]=value,true)});
    for (const result of [0,1,2,3]) {
        const visuals=createSlotRerollVisuals(); let complete=false;
        for (let t=0;t<=10;t+=1/60) complete=paintSlotReroll(ctx,1003,410,{x:374,y:246},2,3,result,.1,t,1/60,visuals,{complete:true,naturalWidth:32});
        assert.equal(complete,true); assert.equal(visuals.broken.size,3-result); assert.equal(visuals.celebrated,true);
    }
    const waiting=createSlotRerollVisuals();
    assert.equal(paintSlotReroll(ctx,1003,410,{x:374,y:246},2,3,null,null,20,.016,waiting,{complete:true,naturalWidth:32}),false);
    assert.equal(waiting.sparks.length,0);
});
