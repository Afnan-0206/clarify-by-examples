import test from 'node:test'
import assert from 'node:assert/strict'
import { readContract } from './contract.mjs'
import { verifyContract } from './verify.mjs'
import { exportIds } from '../../skills/clarify-by-example/examples/export.mjs'

const contract=readContract(new URL('../../examples/contracts/orders.export.1.json',import.meta.url))
test('verify confirmed examples against the actual registered adapter',async()=>{
  const result=await verifyContract(contract,new Map([[contract.id,exportIds]]))
  assert.equal(result.status,'passed')
  assert.equal(result.cases.length,4)
  const broken=await verifyContract(contract,new Map([[contract.id,({rows,page,size})=>rows.slice((page-1)*size,page*size)]]))
  assert.equal(broken.status,'failed')
  assert.ok(broken.cases.some(item=>item.status==='failed'))
})
test('unwired and throwing adapters cannot report a pass or leak details',async()=>{
  assert.equal((await verifyContract(contract,new Map())).status,'unverified')
  const result=await verifyContract(contract,new Map([[contract.id,()=>{throw new Error('PRIVATE_MARKER')}]]))
  assert.equal(result.status,'failed')
  assert.ok(result.cases.every(item=>item.status==='error'))
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE_MARKER/)
})
test('adapter mutation cannot alter a saved input',async()=>{
  const before=structuredClone(contract)
  await verifyContract(contract,new Map([[contract.id,async input=>{const output=exportIds(input);input.rows.length=0;return output}]]))
  assert.deepEqual(contract,before)
})
