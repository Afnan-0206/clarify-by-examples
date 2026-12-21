import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readDecision } from '../skills/clarify-by-example/scripts/decision.mjs'
const base = new URL('../skills/clarify-by-example/', import.meta.url)
const fixture = new URL('examples/export.json', base)

test('reject conflicting, duplicate, incomplete and ambiguous records', t => {
  const dir = mkdtempSync(join(tmpdir(),'decision-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const path = join(dir,'example.json')
  const a = {name:'one',input:{x:1,y:false},expected:null}
  for (const [other, error] of [
    [{name:'two',input:{y:false,x:1},expected:0},/Conflicting/],
    [{...a,name:'two'},/Duplicate/],
    [{...a,expected:undefined},/requires/],
    [{...a,input:2},/unique/],
    [{...a,input:1e30},/strings/]
  ]) {
    writeFileSync(path,JSON.stringify({id:'demo',rule:'example',cases:[a,other]}))
    assert.throws(()=>readDecision(path),error)
  }
})

test('preserves false, zero, null and empty strings in decision files', t => {
  const dir = mkdtempSync(join(tmpdir(),'decision-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const path = join(dir,'falsy.json')
  const decision = {
    id:'identity',
    rule:'Return each input unchanged.',
    cases:[false,0,null,''].map(value => ({
      name:'Preserve '+JSON.stringify(value),input:value,expected:value
    }))
  }
  writeFileSync(path,JSON.stringify(decision))
  assert.deepStrictEqual(readDecision(path),decision)
  delete decision.cases[0].expected
  writeFileSync(path,JSON.stringify(decision))
  assert.throws(()=>readDecision(path),/requires/)
})

function runAdapter(action) {
  const code = 'import {regression} from '+JSON.stringify(new URL('scripts/regression.mjs',base).href)+
    '; regression(new URL('+JSON.stringify(fixture.href)+'),'+action+')'
  const result = spawnSync(process.execPath,['--input-type=module','-e',code],
    {encoding:'utf8',timeout:15000,env:{...process.env,NODE_TEST_CONTEXT:undefined}})
  assert.ifError(result.error)
  assert.doesNotMatch(result.stdout+result.stderr,/unhandledRejection/i)
  return result
}

test('awaits a delayed adapter for every export case', () => {
  const result = runAdapter('async ({rows,excluded})=>{await new Promise(resolve=>setTimeout(resolve,5)); return rows.filter(id=>!excluded.includes(id))}')
  assert.equal(result.status,0,result.stderr+result.stdout)
  for (const {name} of readDecision(fixture).cases) {
    assert.ok(result.stdout.includes(name),result.stdout)
  }
})

test('reports a delayed wrong answer as an assertion failure', () => {
  const result = runAdapter('async ()=>{await new Promise(resolve=>setTimeout(resolve,5)); return []}')
  assert.equal(result.status,1,result.stderr)
  assert.match(result.stdout,/Page two still includes the first match/)
  assert.match(result.stdout,/ERR_ASSERTION/)
})

test('reports adapter rejection separately from a wrong answer', () => {
  const result = runAdapter('async ()=>{throw new Error("export adapter unavailable")}')
  assert.equal(result.status,1,result.stderr)
  assert.match(result.stdout,/Page two still includes the first match/)
  assert.match(result.stdout,/export adapter unavailable/)
  assert.doesNotMatch(result.stdout,/ERR_ASSERTION/)
})

test('actual runner rejects page-only and same-count wrong IDs', () => {
  for (const action of ['({rows})=>rows.slice(2)','({rows})=>rows.slice(0,3)']) {
    const result = runAdapter(action)
    assert.equal(result.status,1,result.stderr)
    assert.match(result.stdout,/Page two still includes/)
    assert.match(result.stdout,/ERR_ASSERTION/)
  }
})
