import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseContract, isScopePath, validateContract } from './contract.mjs'

export const sample = {
  schemaVersion:1,id:'example.rule',revision:1,supersedes:null,
  rule:'Keep the first item',basis:'Synthetic confirmed example',scope:['src/items.mjs'],
  cases:[{name:'distinguishing',input:[1,2],expected:1},{name:'control',input:[3],expected:3}]
}
test('contract schema and runtime accept a versioned confirmed decision', () => {
  const schema = JSON.parse(readFileSync(new URL('../../schemas/intent-contract.schema.json',import.meta.url),'utf8'))
  assert.deepEqual(Object.keys(sample).sort(),schema.required.sort())
  assert.deepEqual(parseContract(JSON.stringify(sample)),sample)
})
test('contract rejects invalid revisions, unsafe paths, invalid evidence and contradictory examples', () => {
  for (const change of [
    {schemaVersion:2},{revision:2},{revision:0},{revision:1,supersedes:1},
    {basis:' '},{scope:[]},{scope:['../src']},{scope:['C:/src']},{scope:['src','src']},
    {scope:['src/*']},{extra:1},{cases:[sample.cases[0],{...sample.cases[0],name:'different',expected:2}]}
  ]) assert.throws(()=>parseContract(JSON.stringify({...sample,...change})))
  assert.throws(()=>parseContract(JSON.stringify(sample).replace('"expected":1','"expected":9007199254740992')))
  for(const path of ['/src','src//file','src/./file','src/../file','src\\file']) assert.equal(isScopePath(path),false)
  assert.equal(isScopePath('src/my files/a.js'),true)
})

test('in-memory validation rejects values that cannot round-trip as safe JSON',()=>{
  for (const expected of [undefined,NaN,Infinity,2**53,new Date(0)]) {
    assert.throws(()=>validateContract({...sample,cases:[{...sample.cases[0],expected},sample.cases[1]]}))
  }
})
