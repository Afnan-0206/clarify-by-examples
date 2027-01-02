import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readDecision, validateDecision, parseDecisionJson } from '../skills/clarify-by-example/scripts/decision.mjs'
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
  const result = runAdapter('async ({rows,excluded})=>{await new Promise(resolve=>setTimeout(resolve,5)); const hidden=new Set(excluded), seen=new Set(), out=[]; for (const id of rows) { if (!hidden.has(id) && !seen.has(id)) { seen.add(id); out.push(id) } } return out}')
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
  const result = runAdapter('async ()=>{await new Promise(resolve=>setImmediate(resolve)); throw new Error("export adapter unavailable")}')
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

test('preserve valid falsy expected values', t => {
  const dir = mkdtempSync(join(tmpdir(), 'decision-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'example.json')

  const decision = {
    id: 'falsy-values',
    rule: 'Preserve valid falsy values',
    cases: [
      { name: 'false value', input: 'a', expected: false },
      { name: 'zero value', input: 'b', expected: 0 },
      { name: 'null value', input: 'c', expected: null },
      { name: 'empty string', input: 'd', expected: '' }
    ]
  }

  writeFileSync(path, JSON.stringify(decision))
  assert.deepStrictEqual(readDecision(path), decision)
})

test('reject missing expected field', t => {
  const dir = mkdtempSync(join(tmpdir(), 'decision-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'example.json')

  writeFileSync(path, JSON.stringify({
    id: 'missing-expected',
    rule: 'Expected field is required',
    cases: [
      { name: 'valid case', input: 'a', expected: false },
      { name: 'missing case', input: 'b' }
    ]
  }))

  assert.throws(() => readDecision(path), /requires exactly/)
})

test('reject duplicate JSON keys before loading a decision at any object depth', t => {
  const dir = mkdtempSync(join(tmpdir(),'decision-duplicates-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file = join(dir,'decision.json')
  const sample = '{"id":"demo","rule":"one","cases":[{"name":"first","input":1,"expected":true},{"name":"second","input":2,"expected":false}]}'
  const variants = [
    sample.replace('"rule":"one"','"rule":"PRIVATE_RULE","rule":"one"'),
    sample.replace('"expected":true','"expected":"PRIVATE_EXPECTED","expected":true'),
    sample.replace('"input":1','"input":{"x":0,"x":1}'),
    sample.replace('"input":1','"input":[{"x":0,"x":1}]'),
    sample.replace('"input":1',String.raw`"input":{"x":0,"\u0078":1}`),
    sample.replace('"input":1','"input":{"PRIVATE_KEY":0,"PRIVATE_KEY":1}')
  ]
  for (const text of variants) {
    writeFileSync(file,text)
    assert.throws(()=>readDecision(file), error => /duplicate JSON key at line \d+, column \d+/.test(error.message) && !error.message.includes('PRIVATE'))
  }
  const valid = sample.replace('"input":1',String.raw`"input":[{"\u0078":0},{"x":{"x":1}},"a\"b:{}",{"__proto__":false,"constructor":true}]`)
  writeFileSync(file,valid)
  assert.deepEqual(readDecision(file),JSON.parse(valid))
})


test('in-memory decisions reject values that cannot round-trip as safe JSON', () => {
  const cyclic = {}
  cyclic.self = cyclic
  const invalid = [undefined, NaN, Infinity, -Infinity, -0, 2 ** 53, 2n,
    new Date(0), new Map(), () => 'PRIVATE_VALUE', Symbol('PRIVATE_VALUE'),
    {nested: undefined}, [1, , 2], cyclic]
  for (const value of invalid) {
    const base = {id:'demo',rule:'example',cases:[
      {name:'first',input:1,expected:true}, {name:'second',input:2,expected:false}
    ]}
    for (const field of ['input','expected']) {
      const decision = {...base,cases:[{...base.cases[0],[field]:value},base.cases[1]]}
      assert.throws(()=>validateDecision(decision), error =>
        error.message === 'Decision must contain safe JSON values')
    }
  }
})

test('in-memory decisions preserve valid nested JSON and return the original record', () => {
  const decision = parseDecisionJson('{"id":"demo","rule":"example","cases":[{"name":"first","input":{"__proto__":null,"nested":[false,0,0.25,"",null]},"expected":{"constructor":true}},{"name":"second","input":[],"expected":-0}]}')
  const before = JSON.stringify(decision)
  assert.equal(validateDecision(decision),decision)
  assert.equal(JSON.stringify(decision),before)
  assert.equal(Object.is(decision.cases[1].expected,0),true)
})
