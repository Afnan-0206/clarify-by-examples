import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildCatalog, loadCatalog, activeContracts, historyFor, affectedContracts } from './catalog.mjs'
import { readContract } from './contract.mjs'

const first=readContract(new URL('../../examples/contracts/orders.export.1.json',import.meta.url))
const second={...first,revision:2,supersedes:1,scope:['src/orders']}
test('catalog keeps ordered history and finds active affected contracts',()=>{
  const catalog=buildCatalog([second,first])
  assert.deepEqual(historyFor(catalog,first.id),[first,second])
  assert.deepEqual(activeContracts(catalog),[second])
  assert.deepEqual(affectedContracts(catalog,['src/orders/export.mjs']),[second])
  assert.deepEqual(affectedContracts(catalog,['src/orders-old/export.mjs']),[])
  assert.throws(()=>affectedContracts(catalog,['../src']))
  assert.throws(()=>buildCatalog([second]))
  assert.throws(()=>buildCatalog([first,first]))
  assert.throws(()=>buildCatalog([first,{...second,revision:3,supersedes:2}]))
})
test('catalog reads only regular JSON files and hides malformed content',t=>{
  const dir=mkdtempSync(join(tmpdir(),'clarify contracts '))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  assert.equal(loadCatalog(dir).size,0)
  writeFileSync(join(dir,'contract.json'),JSON.stringify(first))
  writeFileSync(join(dir,'note.txt'),'not JSON')
  mkdirSync(join(dir,'nested.json'))
  try { symlinkSync('contract.json',join(dir,'alias.json')) } catch (error) {
    if (error.code!=='EPERM' && error.code!=='EACCES') throw error
  }
  assert.deepEqual(activeContracts(loadCatalog(dir)),[first])
  writeFileSync(join(dir,'bad.json'),'PRIVATE_MARKER')
  assert.throws(()=>loadCatalog(dir),{message:'Invalid contract file: "bad.json"'})
})
