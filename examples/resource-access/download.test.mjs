import test from 'node:test'
import assert from 'node:assert/strict'
import {downloadableIds,publishedOnlyIds} from './download.mjs'
import {resources,users} from './fixtures.mjs'
test('basic public-only test cannot distinguish implementations',()=>{
  const input={resources:resources.filter(r=>r.visibility==='public'),user:users.alpha}
  assert.deepEqual(downloadableIds(input),['public-guide'])
  assert.deepEqual(publishedOnlyIds(input),['public-guide'])
})
test('reference preserves membership and removes duplicate IDs in source order',()=>{
  const input={resources:[resources[0],...resources,resources[1]],user:users.alpha}
  assert.deepEqual(downloadableIds(input),['public-guide','a-notes'])
})
