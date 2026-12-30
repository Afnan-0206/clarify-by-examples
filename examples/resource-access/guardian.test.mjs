import test from 'node:test'
import assert from 'node:assert/strict'
import {compareDemo} from './guardian.mjs'
test('guardian exposes a cross-workspace leak while preserving the public control',async()=>{
  const {original,fixed}=await compareDemo()
  assert.equal(original.status,'blocked')
  assert.equal(fixed.status,'passed')
  assert.equal(original.verification[0].cases[3].status,'passed')
  assert.equal(original.verification[0].cases[0].status,'failed')
  assert.equal(original.verification[0].cases[1].status,'failed')
  assert.equal(original.verification[0].cases[2].status,'failed')
  assert.ok(fixed.verification[0].cases.every(item=>item.status==='passed'))
})
