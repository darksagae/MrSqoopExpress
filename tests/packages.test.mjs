import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import ts from 'typescript'
const input = await fs.readFile(new URL('../api/orders/item.ts', import.meta.url), 'utf8')
const source = ts.transpileModule(input.replace(/^import[\s\S]*?from ['"][^'"]+['"];?\n/gm, '').replace('export default ', ''), {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
const make = new Function('requireAdmin', 'updateOrderPackages', 'advanceOrder', `${source}; return handler`)
async function run(value, authorized = true) {
 const calls=[]
 const handler=make(async()=>authorized,async(id,n)=>{calls.push([id,n]);return {id,totalPackages:n}},async()=>{throw Error('Package edit must not advance tracking')})
 const res={statusCode:200,status(n){this.statusCode=n;return this},json(data){this.data=data;return this}}
 await handler({method:'PATCH',query:{id:'existing-order'},body:{totalPackages:value}},res)
 return {...res,calls}
}
test('editing package count preserves tracking progress',async()=>{const r=await run(3);assert.equal(r.statusCode,200);assert.equal(r.data.order.totalPackages,3);assert.deepEqual(r.calls,[['existing-order',3]])})
test('reject invalid package counts without changing data',async()=>{for(const n of [0,-1,1.5,'3',null,1000001]){const r=await run(n);assert.equal(r.statusCode,400);assert.deepEqual(r.calls,[])}})
test('unauthorized caller cannot edit package counts',async()=>{const r=await run(3,false);assert.deepEqual(r.calls,[])})
