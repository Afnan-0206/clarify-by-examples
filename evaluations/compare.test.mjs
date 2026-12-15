import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compare, parse } from '../skills/clarify-by-example/scripts/compare.mjs'

const skill = new URL('../skills/clarify-by-example/', import.meta.url)
const sample = () => parse(readFileSync(new URL('examples/order-rules.json', skill), 'utf8'))
const run = data => spawnSync(process.execPath, [
  fileURLToPath(new URL('scripts/compare.mjs', skill)), '-'
], { input: data, encoding: 'utf8', timeout: 5000 })

test('prefer a balanced split and decline to choose between rivals that agree', () => {
  const doc = sample()
  assert.equal(compare(doc).next, 'newer-first')
  doc.cases[0].answer = 'A'
  assert.deepEqual(compare(doc).candidates, ['first', 'newest'])
  assert.equal(compare(doc).next, 'newer-last')
  doc.cases[1].answer = 'A'
  assert.equal(compare(doc).status, 'one-candidate')
  assert.deepEqual(compare(doc).candidates, ['newest'])
  doc.chosen = 'first'
  assert.equal(compare(doc).status, 'conflict')
  doc.cases[0].answer = 'unexpected'
  assert.deepEqual(compare(doc).compatibleWithAnswers, [])
})

test('three distinct survivors in one case remove redundant probes', () => {
  const doc = sample()
  doc.cases.push({id:'middle', input:['A','C','B'], outputs:['A','B','C']})
  assert.equal(compare(doc).next, 'middle')
  doc.chosen = 'newest'
  assert.deepEqual(compare(doc).minimumChecks, ['middle'])
})

test('unobserved controls and indistinguishable rules remain explicit', () => {
  const doc = sample()
  doc.cases.shift()
  doc.cases[0].answer = 'A'
  assert.equal(compare(doc).status, 'need-new-input')
  doc.chosen = 'newest'
  assert.deepEqual(compare(doc).indistinguishable, ['last'])
  assert.equal(compare(doc).status, 'plan')
  doc.cases[0].observed = 'A'
  assert.equal(compare(doc).status, 'partial')
  assert.deepEqual(compare(doc).missing, ['single'])
  doc.cases[1].observed = 'A'
  assert.equal(compare(doc).status, 'consistent')
  assert.deepEqual(compare(doc).compatibleWithObservations, ['last','newest'])
})

test('null, false, zero and missing are separate. Arrays keep order and objects ignore key order', () => {
  const doc = {
    rules:['exact','wrong'], chosen:'exact',
    cases:[
      {id:'n',input:0,outputs:[null,0],observed:null},
      {id:'b',input:1,outputs:[false,0],observed:0},
      {id:'o',input:2,outputs:[{a:1,b:2},{b:2,a:1}],observed:{b:2,a:1}},
      {id:'a',input:3,outputs:[[1,2],[2,1]],observed:[2,1]},
      {id:'m',input:4,outputs:[true,false]}
    ]
  }
  const result = compare(doc)
  assert.equal(result.status, 'mismatch')
  assert.deepEqual(result.mismatches, ['b','a'])
  assert.deepEqual(result.matches, ['n','o'])
  assert.deepEqual(result.missing, ['m'])
  assert.deepEqual(result.compatibleWithObservations, [])
})

test('reject ambiguous data formats instead of silently dropping them', () => {
  for (const mutate of [
    d => { d.rules[1] = d.rules[0] },
    d => { d.rules = [] },
    d => { d.chosen = 'unknown' },
    d => { d.cases[0].observed = null },
    d => { d.cases[0].output = 'misspelling' },
    d => { d.cases[0].outputs.pop() },
    d => { d.cases[1].input = d.cases[0].input },
    d => { d.cases[1].id = d.cases[0].id },
    d => { delete d.cases[0].input },
    d => { d.cases.length = 65 }
  ]) {
    const doc = sample()
    mutate(doc)
    assert.throws(() => compare(doc))
  }
  for (const text of ['[', '1e999', '9007199254740993', 'x'.repeat(1048577)]) {
    assert.throws(() => parse(text))
  }
  assert.equal(parse('\uFEFF-0'), 0)
})

test('CLI separates comparison outcomes from usage errors and omits case payloads', () => {
  const doc = sample()
  doc.cases[0].input = 'private-value'
  assert.equal(run(JSON.stringify(doc)).status, 0)
  doc.chosen = 'newest'
  doc.cases[0].observed = 'private-value'
  const mismatch = run(JSON.stringify(doc))
  assert.equal(mismatch.status, 1)
  assert.equal(JSON.parse(mismatch.stdout).status, 'mismatch')
  assert.doesNotMatch(mismatch.stdout, /private-value/)
  const broken = run('{"private-value":')
  assert.equal(broken.status, 2)
  assert.doesNotMatch(broken.stderr, /private-value/)
})

test('minimum check selection agrees with exhaustive search on 250 generated matrices', () => {
  let seed = 20261214
  const random = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n)
  for (let trial = 0; trial < 250; trial++) {
    const rules = Array.from({length:2 + random(11)}, (_,i) => 'r' + i)
    const cases = Array.from({length:1 + random(8)}, (_,i) =>
      ({ id:'c' + i, input:i, outputs:rules.map(() => random(3)) }))
    const pick = random(rules.length)
    const result = compare({rules, chosen:rules[pick], cases})
    const rivals = rows => rules.filter((_,j) =>
      rows.some(row => row.outputs[pick] !== row.outputs[j]))
    const target = rivals(cases)
    assert.deepEqual(rivals(cases.filter(c => result.minimumChecks.includes(c.id))), target)
    assert.deepEqual(result.indistinguishable,
      rules.filter((r,i) => i !== pick && !target.includes(r)))
    let minimum = cases.length
    for (let mask = 0; mask < 2 ** cases.length; mask++) {
      const rows = cases.filter((_,i) => mask & (1 << i))
      if (rows.length < minimum && rivals(rows).length === target.length) minimum = rows.length
    }
    assert.equal(result.minimumChecks.length, minimum)
  }
})
