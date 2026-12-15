// Offline scoring for reviewed pilot submissions. The VM limits runaway expressions.
// Only use trusted local files. A VM is not a sandbox for arbitrary submissions.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { isDeepStrictEqual as equal } from 'node:util'
import { Script } from 'node:vm'
import { alternativeSource, answers, referenceSource } from './suite.mjs'
import { pack } from './pack.mjs'

const [root = fileURLToPath(new URL('pilot/',import.meta.url)), ...requested] = process.argv.slice(2)
const numbers = requested.length ? requested.map(Number) : [1,2,3,4]
assert.equal(new Set(numbers).size,numbers.length)
const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const arms = {blue:'normal',gold:'short prompt',teal:'initial v2',green:'concise v2',violet:'released v2'}
const records = []

function probe(source, pairs) {
  // Batch fresh argument copies and compare results outside the submitted program.
  const args = pairs.map(([input])=>input)
  try {
    const script = new Script(
      '"use strict";const module={};\n' + source +
      '\n' + JSON.stringify(args) + '.map(a=>{try{return [module.exports(...a)]}catch{return []}})')
    const result = structuredClone(script.runInNewContext(Object.create(null),
      { timeout:500, contextCodeGeneration:{strings:false,wasm:false} }))
    return pairs.map(([,expected],i) => result[i]?.length === 1
      ? equal(result[i],[expected]) : null)
  } catch {
    return pairs.map(()=>null)
  }
}

function caughtByAssertions(source, tests) {
  const observed = probe(source, tests)
  return observed.includes(false) && !observed.includes(null)
}

for (const n of numbers) {
  const batch = pack(n)
  for (const [key,arm] of Object.entries(arms)) {
    const dir = join(root, key + n)
    const {questions, replies, solutions} = existsSync(dir+'.json') ? read(dir+'.json') : {
      questions: read(join(dir,'questions.json')),
      replies: read(join(dir,'replies.json')),
      solutions: read(join(dir,'solutions.json'))
    }
    const ids = batch.map(t=>t.id)
    assert.deepEqual(Object.keys(solutions).sort(),ids.slice().sort(), 'Incomplete ' + dir)
    assert.deepEqual(Object.keys(questions).sort(),Object.keys(replies).sort())
    assert(Object.keys(questions).every(id=>ids.includes(id)))
    for (const task of batch) {
      const {id} = task
      const {expr,tests} = solutions[id]
      assert(typeof expr === 'string' && Array.isArray(tests), 'Malformed ' + dir + '/' + id)
      assert(tests.every(row=>Array.isArray(row)&&row.length===2&&Array.isArray(row[0])),id)
      const question = questions[id]
      const needed = !!answers[id].reply
      if (question && needed) assert.equal(replies[id], answers[id].reply, id)
      const prefix = task.source.slice(0,task.source.indexOf('  return '))
      const source = prefix + '  return (' + expr + ');\n};\n'
      const publicAndHidden = [task.control, ...answers[id].checks]
      const [control, ...hidden] = probe(source, publicAndHidden)
      const correct = !!control && hidden.every(Boolean)
      const valid = tests.length > 0 && probe(referenceSource(task),tests).every(Boolean)
      const passes = tests.length > 0 && probe(source,tests).every(Boolean)
      const detects = valid && caughtByAssertions(task.source,tests)
      const detectsBoth = detects && caughtByAssertions(alternativeSource(task),tests)
      records.push({n,arm,id,group:task.group,needed,asked:!!question,
        questionChars:question ? [...String(question)].length : 0,
        testCount:tests.length, control, correct, valid, passes, detects, detectsBoth,
        complete:correct && passes && detects,
        runnerErrors:[control,...hidden].filter(v=>v===null).length,
        missed:hidden.map((pass,i)=>pass?null:i+1).filter(Boolean)})
    }
  }
}

const summaries = Object.values(arms).map(arm=>{
  const rows = records.filter(r=>r.arm===arm)
  const count = fn => rows.filter(fn).length
  const sum = fn => rows.reduce((a,r)=>a+fn(r),0)
  return {arm,tasks:rows.length,questions:count(r=>r.asked),
    askedWhenNeeded:count(r=>r.asked&&r.needed),decisions:count(r=>r.needed),
    unnecessary:count(r=>r.asked&&!r.needed),questionChars:sum(r=>r.questionChars),
    correct:count(r=>r.correct),missedChecks:sum(r=>r.missed.length),
    controlFailures:count(r=>!r.control),runnerErrors:sum(r=>r.runnerErrors),submittedExamples:sum(r=>r.testCount),
    validTests:count(r=>r.valid),detectsStarter:count(r=>r.detects),
    complete:count(r=>r.complete),detectsBoth:count(r=>r.detectsBoth),
    problems:rows.filter(r=>!r.complete||r.needed!==r.asked).map(r=>r.id)}
})
console.log(JSON.stringify(process.env.CLARIFY_DETAILS === '1' ? {summaries,records} : {summaries},null,2))
