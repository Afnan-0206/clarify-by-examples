import test from 'node:test'
import assert from 'node:assert/strict'
import { readContract } from './contract.mjs'
import { buildCatalog } from './catalog.mjs'
import { reviewContracts } from './guardian.mjs'
import { exportIds } from '../../skills/clarify-by-example/examples/export.mjs'
const contract=readContract(new URL('../../examples/contracts/orders.export.1.json',import.meta.url))
const base=buildCatalog([contract])
const adapters=new Map([[contract.id,exportIds]])
test('unchanged contract passes with a verified adapter and scope evidence',async()=>{
  const result=await reviewContracts({base,proposed:base,adapters,changedPaths:contract.scope})
  assert.equal(result.status,'passed')
  assert.ok(result.findings.some(item=>item.kind==='scope-touched'))
  assert.equal(result.verification[0].status,'passed')
})
test('rewriting or removing the baseline cannot hide a behavior regression',async()=>{
  const broken=({rows,page,size})=>rows.slice((page-1)*size,page*size)
  const hacked={...contract,cases:contract.cases.map(item=>({...item,expected:broken(item.input)}))}
  const result=await reviewContracts({base,proposed:buildCatalog([hacked]),adapters:new Map([[contract.id,broken]])})
  assert.equal(result.status,'blocked')
  assert.ok(result.findings.some(item=>item.kind==='history-rewritten'))
  assert.ok(result.findings.some(item=>item.kind==='behavior-mismatch'))
  const removed=await reviewContracts({base,proposed:buildCatalog([]),adapters})
  assert.equal(removed.status,'blocked')
  assert.equal(removed.verification[0].status,'passed')
})
test('a new contract or revision requires review even with green adapter results',async()=>{
  const newRevision={...contract,revision:2,supersedes:1}
  const result=await reviewContracts({base,proposed:buildCatalog([contract,newRevision]),adapters})
  assert.equal(result.status,'review-required')
  assert.ok(result.findings.some(item=>item.kind==='new-revision'))
  assert.equal(result.verification.length,2)
  const fresh=await reviewContracts({base:buildCatalog([]),proposed:base,adapters})
  assert.equal(fresh.status,'review-required')
  assert.equal((await reviewContracts({base,proposed:base})).status,'review-required')
  assert.equal((await reviewContracts({base:buildCatalog([]),proposed:buildCatalog([])})).status,'review-required')
})
