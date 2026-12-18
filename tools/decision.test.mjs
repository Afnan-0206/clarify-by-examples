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

test('actual runner rejects page-only and same-count wrong IDs', () => {
  for (const action of ['({rows})=>rows.slice(2)','({rows})=>rows.slice(0,3)']) {
    const code = 'import {regression} from '+JSON.stringify(new URL('scripts/regression.mjs',base).href)+
      '; regression(new URL('+JSON.stringify(fixture.href)+'),'+action+')'
    const result = spawnSync(process.execPath,['--input-type=module','-e',code],
      {encoding:'utf8',env:{...process.env,NODE_TEST_CONTEXT:undefined}})
    assert.equal(result.status,1,result.stderr)
    assert.match(result.stdout,/Page two still includes/)
    assert.match(result.stdout,/ERR_ASSERTION/)
  }
})
