import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import ts from 'typescript'
async function compile(path) {
 const text=await fs.readFile(new URL(path,import.meta.url),'utf8')
 return ts.transpileModule(text.replace(/^import.*\n/gm,'').replace(/^export /gm,''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
}
const stages=['Order Confirmed','Order Processing','Package Shipped to International Address','Package Received at International Address','Package in Transit to Uganda','Customs Clearance Started','Customs Clearance Complete','Package Arrived at Kampala Office','Package Ready for Pick Up','Order Delivered']
const build=new Function('TRACKING_STAGES',`${await compile('../src/app/lib/ordersStore.ts')}; return buildTimeline`)(stages)
const row={id:'id',tracking_id:'TRACK',customer_name:'Customer',phone:'0700000000',website_shipped_from:'Store',billing_ugx:0,current_stage_index:0,status_history:[],created_at:'2026-11-01T00:00:00Z'}
test('customer timeline hides three removed stages and retains historical progress',()=>{
 const timeline=build({createdAt:row.created_at,currentStageIndex:4,statusHistory:[{stageIndex:3,timestamp:'2026-11-02T00:00:00Z'}]})
 assert.equal(timeline.length,7);assert.equal(timeline[0].label,stages[3]);assert.equal(timeline[0].status,'completed');assert.equal(timeline[1].status,'current');assert.notEqual(timeline[0].date,'Pending')
})
test('pre-warehouse orders do not falsely show warehouse receipt',()=>{
 for(const currentStageIndex of [0,1,2]) assert.ok(build({createdAt:row.created_at,currentStageIndex,statusHistory:[]}).every(s=>s.status==='pending'))
})
const server=await compile('../api/_lib/orders.ts')
test('admin advances existing early orders directly to warehouse receipt, retaining later indices',async()=>{
 for(const stage of [0,1,2,3,8]) {
  let values
  const sql=async(strings,...params)=>{if(strings.join('').includes('SELECT *'))return [{...row,current_stage_index:stage}];values=params;return [{...row,current_stage_index:params[0],status_history:JSON.parse(params[1])}]}
  const advance=new Function('getSql',`${server};return advanceOrder`)(()=>sql)
  const order=await advance('id');assert.equal(order.currentStageIndex,Math.max(3,stage+1));assert.equal(values[0],Math.max(3,stage+1))
 }
})
