import test from "node:test";
import assert from "node:assert/strict";
import { getQuickSaleSelection, isValidShopSale, updateQuickSaleQuantity } from "./quick-sale-selection.ts";

const items = [
    {id:"sword",idItem:1,type:"equip",price:150},
    {id:"second-sword",idItem:1,type:"equip",price:200},
    {id:"potions",type:"utility",price:10,cantidad:10,maxCantidad:200},
    {id:"single",type:"utility",price:25,cantidad:1,maxCantidad:1},
];

test("suma precios por unidad y selecciona instancias distintas aunque compartan catálogo",()=>{
    const selection=getQuickSaleSelection(items,{sword:1,"second-sword":1,potions:3,single:1});
    assert.equal(selection.total,405); assert.equal(selection.entries.length,4);
    assert.equal(isValidShopSale(items,selection.entries),true);
});

test("quitar un ítem seleccionado actualiza el total y conserva los demás",()=>{
    const before={sword:1,potions:3};
    const next=updateQuickSaleQuantity(before,"sword",0);
    assert.deepEqual(before,{sword:1,potions:3}); assert.deepEqual(next,{potions:3});
    assert.equal(getQuickSaleSelection(items,next).total,30);
    assert.deepEqual(updateQuickSaleQuantity(next,"potions",0),{});
});

test("reconcilia la selección con el inventario actual, sin exceder existencias",()=>{
    const result=getQuickSaleSelection(items,{missing:1,sword:10,potions:99,single:-1});
    assert.deepEqual(result.quantities,{sword:1,potions:10}); assert.equal(result.total,250);
});

test("rechaza la venta completa si hay cantidades inválidas, duplicados o ítems ausentes",()=>{
    for(const entries of [[],[{itemId:"sword",quantity:2}],[{itemId:"potions",quantity:11}],[{itemId:"single",quantity:0}],[{itemId:"potions",quantity:1.5}],[{itemId:"missing"}],[{itemId:"sword"},{itemId:"sword"}]]) assert.equal(isValidShopSale(items,entries),false);
});
