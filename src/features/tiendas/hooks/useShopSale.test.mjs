import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const directory=path.dirname(fileURLToPath(import.meta.url));
const setup=({fail=false,queued=false}={})=>{
    const states=[],refs=[],cleanups=[],requests=[],errors=[],notices=[],loading=[],cache=new Map();
    let stateIndex=0,refIndex=0,resolveRequest,enterQueue;
    const pending=new Promise(resolve=>{resolveRequest=resolve;}),queue=new Promise(resolve=>{enterQueue=resolve;});
    const context={
        character:{id:"character/id",yang:100,inventario:[{id:"sword",type:"equip",price:150},{id:"potions",type:"utility",cantidad:10,price:10},{id:"other",type:"utility",cantidad:5,price:2}]},
        runCharacterMutation:async(_,action)=>{if(queued)await queue;return action();},
        applyShopSaleResponse(id,response){assert.equal(id,"character/id");context.character=load(path.resolve(directory,"../../characterSession/utils/apply-shop-sale-response.ts")).applyShopSaleResponseToCharacter(context.character,response);},
    };
    const react={
        useState(initial){const index=stateIndex++;if(!(index in states))states[index]=initial;return[states[index],value=>{states[index]=value;}];},
        useRef(initial){const index=refIndex++;return refs[index]??(refs[index]={current:initial});},
        useEffect(fn){const cleanup=fn();if(cleanup)cleanups.push(cleanup);},
    };
    function load(filename){
        if(cache.has(filename))return cache.get(filename);
        const exports={};cache.set(filename,exports);
        vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require(name){
            if(name==="react")return react;
            if(name.endsWith("useCharacterSession"))return{useCharacterSession:()=>context};
            if(name.endsWith("useModal"))return{useModal:()=>({showLoadingModal:()=>loading.push("open"),closeLoadingModal:()=>loading.push("close"),showErrorModal:error=>errors.push(error),showNotificationModal:notice=>notices.push(notice)})};
            if(name.endsWith("api/http"))return{http:{post:async(url,body)=>{requests.push({url,body});if(fail)throw Error("HTTP error");return{data:{data:await pending}};}}};
            return load(path.resolve(path.dirname(filename),name.endsWith(".ts")?name:name+".ts"));
        }});return exports;
    }
    const {useShopSale}=load(path.join(directory,"useShopSale.ts"));
    const render=()=>{stateIndex=0;refIndex=0;return useShopSale("general");};
    const response=[{itemId:"sword",quantity:1,totalPrice:150,yang:280,updatedItems:[{id:"sword"}]},{itemId:"potions",quantity:3,totalPrice:30,yang:280,updatedItems:[{id:"potions",cantidad:7}]}];
    return{render,context,requests,errors,notices,loading,response,resolve:()=>resolveRequest(response),enterQueue:()=>enterQueue(),unmount:()=>cleanups.forEach(fn=>fn())};
};

test("envía toda la selección en una sola petición y aplica inventario y saldo final sin duplicarlo",async()=>{
    const state=setup(),before=structuredClone(state.context.character);
    const entries=[{itemId:"sword",quantity:1},{itemId:"potions",quantity:3}],pending=state.render().sellMany(entries);
    await state.render().sellMany(entries);assert.equal(state.requests.length,1);assert.equal(state.render().isPending,true);
    assert.equal(state.requests[0].url,"npc/shops/general/characters/character%2Fid/sell");
    assert.equal(JSON.stringify(state.requests[0].body),JSON.stringify(entries));assert.deepEqual(state.context.character,before);
    state.resolve();assert.equal(await pending,state.response);
    assert.equal(state.context.character.yang,280);assert.equal(state.context.character.inventario.some(item=>item.id==="sword"),false);
    assert.equal(state.context.character.inventario.find(item=>item.id==="potions").cantidad,7);
    assert.equal(state.context.character.inventario.find(item=>item.id==="other").cantidad,5);assert.equal(state.render().isPending,false);
});

test("revalida toda la selección al salir de la cola; no vende parcialmente si el inventario cambió",async()=>{
    const state=setup({queued:true});
    const pending=state.render().sellMany([{itemId:"sword",quantity:1},{itemId:"potions",quantity:3}]);
    state.context.character={...state.context.character,inventario:state.context.character.inventario.map(item=>item.id==="potions"?{...item,cantidad:2}:item)};state.render();
    state.enterQueue();assert.equal(await pending,undefined);assert.equal(state.requests.length,0);assert.equal(state.notices.length,1);assert.equal(state.context.character.yang,100);
});

test("un fallo HTTP mantiene ítems y yang sin confirmar ventas",async()=>{
    const state=setup({fail:true}),before=structuredClone(state.context.character);
    assert.equal(await state.render().sellMany([{itemId:"sword",quantity:1}]),undefined);
    assert.deepEqual(state.context.character,before);assert.equal(state.errors.length,1);assert.equal(state.render().isPending,false);assert.deepEqual(state.loading,["open","close"]);
});

test("salir de la tienda durante HTTP conserva la actualización del personaje",async()=>{
    const state=setup(),pending=state.render().sellMany([{itemId:"sword",quantity:1},{itemId:"potions",quantity:3}]);
    state.unmount();state.resolve();await pending;assert.equal(state.context.character.yang,280);
});
