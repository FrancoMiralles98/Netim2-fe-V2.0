import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { getGoldsmithInventoryTargets } from "../tutorial/goldsmith-tutorial.ts";

function setup() {
    const states=[],selected={},sales=[],confirmations=[];let index=0,active=true;
    const items=[{id:"sword",type:"equip",size:{rows:2,cols:1},position:{row:0,col:0}},
        {id:"potions",type:"utility",type_utility:"poción",maxCantidad:200,cantidad:10,size:{rows:1,cols:1},position:{row:0,col:1}},
        {id:"single",type:"utility",type_utility:"utility",maxCantidad:1,cantidad:1,size:{rows:1,cols:1},position:{row:0,col:2}}];
    const jsx=(type,props)=>({type,props}),exports={};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(new URL("./Inventory.tsx",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require(name){
        if(name==="react/jsx-runtime")return{jsx,jsxs:jsx};
        if(name==="react")return{useState:initial=>{const i=index++;if(!(i in states))states[i]=initial;return[states[i],value=>{states[i]=typeof value==="function"?value(states[i]):value;}];},useEffect(){}};
        if(name.endsWith("inventory.constants"))return{INVENTORY_COLUMNS:16,INVENTORY_ROWS:6,INVENTORY_SLOT_SIZE:32};
        if(name.endsWith("useModal"))return{useModal:()=>({showActionModal:config=>confirmations.push(config)})};
        if(name.endsWith("useCharacterSession"))return{useCharacterSession:()=>({})};
        if(name.endsWith("useInventoryActions"))return{useInventoryActions:()=>({isPending:false})};
        if(name.endsWith("useEquipmentActions"))return{useEquipmentActions:()=>({isPending:false})};
        if(name.endsWith("usePotionActions"))return{usePotionActions:()=>({isPending:false})};
        if(name.endsWith("useBuffActions"))return{useBuffActions:()=>({isPending:false})};
        if(name.endsWith("useChestActions"))return{useChestActions:()=>({isPending:false})};
        if(name.endsWith("forge-item"))return{canForgeItem:()=>false};
        if(name.endsWith("InventoryItemSlot"))return{InventoryItemSlot:"InventoryItemSlot"};
        if(name.endsWith("goldsmith-tutorial"))return{getGoldsmithInventoryTargets};
        return {};
    }});
    const render=()=>{index=0;const tree=exports.Inventory({items,character:{id:"character",inventario:items},quickSale:active,saleQuantities:selected,onSelectSale:(item,quantity)=>{if(quantity)selected[item.id]=quantity;else delete selected[item.id];},onSell:async(item,quantity)=>sales.push({item,quantity})});
        const slots=[];function walk(node){if(Array.isArray(node)){node.forEach(walk);return;}if(!node?.props)return;if(node.type==="InventoryItemSlot")slots.push(node.props);walk(node.props.children);}walk(tree);return Object.fromEntries(slots.map(slot=>[slot.item.id,slot]));};
    return{render,selected,sales,confirmations,disable:()=>{active=false;}};
}

test("clic y segundo clic seleccionan y quitan equipos y unidades únicas, sin vender",()=>{
    const state=setup();
    for(const id of ["sword","single"]){state.render()[id].onToggleMenu();assert.equal(state.render()[id].saleQuantity,1);state.render()[id].onToggleMenu();assert.equal(state.render()[id].saleQuantity,0);}
    assert.equal(state.sales.length,0);
});

test("un stack abre cantidades; confirmar marca la cantidad y un nuevo clic la elimina",()=>{
    const state=setup();state.render().potions.onToggleMenu();
    assert.equal(state.render().potions.quantityOpen,true);assert.equal(state.render().potions.quantityAction,"selectSale");
    assert.equal(state.selected.potions,undefined);state.render().potions.onConfirmQuantity(3);
    assert.equal(state.render().potions.saleQuantity,3);assert.equal(state.render().potions.quantityOpen,false);
    state.render().potions.onToggleMenu();assert.equal(state.selected.potions,undefined);assert.equal(state.sales.length,0);
});

test("sin venta rápida se conserva el menú y la confirmación de venta individual",()=>{
    const state=setup();state.disable();state.render().sword.onToggleMenu();assert.equal(state.render().sword.menuOpen,true);
    state.render().sword.onSell();assert.equal(state.confirmations.length,1);assert.equal(state.sales.length,0);
    assert.equal(state.render().sword.selectionMode,false);
});
