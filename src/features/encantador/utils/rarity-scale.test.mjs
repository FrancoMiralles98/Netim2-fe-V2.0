import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

const exports = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./rarity-scale.ts",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});
const {buildRarityScale}=exports;
const config={Comun:{minPercentage:0},Magico:{minPercentage:0,minPercentageExclusive:true},Raro:{minPercentage:25},Epico:{minPercentage:50},Unico:{minPercentage:75},Ancestral:{minPercentage:90}};
const thresholds={Comun:0,Magico:0,Raro:5.25,Epico:10.5,Unico:15.75,Ancestral:18.9};

test("usa el maxWeight recibido y los mismos porcentajes de rareza del backend",()=>{
    for(const maximum of [18,21,35]){
        const scale=buildRarityScale(thresholds,config,maximum);
        assert.equal(scale.maximum,maximum);
        assert.equal(scale.segments.find(segment=>segment.rarity==="Raro").start,maximum*.25);
        assert.ok(Math.abs(scale.segments.reduce((sum,segment)=>sum+segment.width,0)-100)<1e-9);
    }
});

test("peso 2.9 y maxWeight 21 permanecen en Magico, independientemente del ItemLv",()=>{
    for(const itemLv of [0,1,50,100,200]){
        const item={itemLv,weight:2.9,maxWeight:21,rarity:"Magico"};
        const scale=buildRarityScale(thresholds,config,item.maxWeight);
        const segment=scale.segments.find(segment=>segment.start<item.weight&&segment.end>item.weight);
        assert.equal(segment.rarity,item.rarity);
        assert.equal(item.weight/scale.maximum*100,2.9/21*100);
    }
});

test("mantiene compatibilidad con sesiones anteriores y rechaza máximos inválidos",()=>{
    assert.ok(Math.abs(buildRarityScale(thresholds,config).maximum-21)<1e-9);
    for(const value of [0,-1,NaN,Infinity]) assert.equal(buildRarityScale(thresholds,config,value),null);
});
