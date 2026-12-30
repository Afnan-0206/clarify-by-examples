import test from 'node:test'
import assert from 'node:assert/strict'
import {canDownload} from './policy.mjs'
import {resources,users} from './fixtures.mjs'
test('policy distinguishes public, member, other workspace and draft resources',()=>{
  assert.deepEqual(resources.map(r=>canDownload(r,users.alpha)),[true,true,false,false,false])
  assert.deepEqual(resources.map(r=>canDownload(r,users.beta)),[true,false,true,false,false])
  assert.deepEqual(resources.map(r=>canDownload(r,null)),[true,false,false,false,false])
})
test('unknown visibility is denied even for a member',()=>{
  assert.equal(canDownload({...resources[1],visibility:'unknown'},users.alpha),false)
})
