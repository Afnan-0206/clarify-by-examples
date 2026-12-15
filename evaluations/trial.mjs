import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { alternativeSource, answers, check, groups, prepare, prompt, referenceSource, scratch, tasks } from './suite.mjs'

const worker = (script, args, cwd) => {
  const file = fileURLToPath(new URL(script, import.meta.url))
  // Start a separate runner even if invoked from another node --test process.
  const env = {...process.env}
  delete env.NODE_TEST_CONTEXT
  const proc = spawnSync(process.execPath, [file, ...args],
    { cwd, env, encoding: 'utf8', timeout:30000, windowsHide:true })
  if (proc.error) throw proc.error
  if (proc.status !== 0) throw Error(proc.stderr || 'Runner exited before finishing')
  return JSON.parse(proc.stdout.trim().split(/\r?\n/).at(-1))
}

function validate(root) {
  let hidden = 0, controls = 0, defects = 0
  const suites = []
  for (const task of tasks.values()) {
    const {id} = task
    const original = join(root, id)
    const reference = join(root, id + '-reference')
    const alternative = join(root, id + '-alternative')
    prepare(task,original)
    prepare(task,reference,referenceSource(task))
    prepare(task,alternative,alternativeSource(task))
    const before = check(task, original)
    const after = check(task, reference)
    const rival = check(task, alternative)
    const label = id + ': '
    assert.equal(before[0].result,'pass',label + 'starter fails control')
    assert(!before.some(r => r.result==='error'),label + JSON.stringify(before))
    assert(before.slice(1).some(r=>r.result==='mismatch'),label + 'starter already passes')
    assert.equal(rival[0].result,'pass',label + 'alternative fails control')
    assert(!rival.some(r => r.result==='error'),label + JSON.stringify(rival))
    assert(rival.slice(1).some(r=>r.result==='mismatch'),label + 'alternative already passes')
    assert(after.every(r=>r.result==='pass'),label + JSON.stringify(after))
    if (task.clients) {
      const clients = new Set(answers[id].checks.map(([args])=>args[0]))
      assert(task.clients.every(name=>clients.has(name)),label + 'missing consumer')
    }
    controls++
    defects++
    hidden += after.length - 1
    for (const path of [original,reference,alternative]) suites.push(join(path,'rule.test.cjs'))
  }
  console.log(controls + ' passing starter controls, ' + defects + ' detected starter defects and as many faulty alternatives')
  console.log(hidden + ' hidden checks and ' + controls + ' controls passed on reference solutions')
  // Chunk for Windows command line limits and bounded per-run time.
  let passes = 0
  for (let i=0; i<suites.length; i+=20) {
    const r = worker('test-events.mjs', suites.slice(i,i+20), root)
    assert.equal(r.assertions + r.otherFailures + r.skipped, 0, JSON.stringify(r))
    passes += r.passed
  }
  assert.equal(passes,3*(tasks.size + groups.misleading))
  console.log(passes + ' public test executions passed across starters, references and alternatives')
}

function strength(task, folder) {
  // Check the patch, reference and both intentionally faulty implementations.
  // Each runs in a fresh temporary copy with the original caller interfaces.
  const tests = readdirSync(folder,{withFileTypes:true})
    .filter(f=>f.isFile() && f.name.endsWith('.test.cjs')).map(f=>f.name)
  if (!tests.length) throw Error('No top-level *.test.cjs files found')
  const source = readFileSync(join(folder,'rule.cjs'),'utf8')
  const runSuite = (dest, code) => {
    prepare(task, dest, code)
    for (const name of tests) writeFileSync(join(dest,name), readFileSync(join(folder,name)))
    return worker('test-events.mjs', tests, dest)
  }
  return scratch(root => {
    const current = runSuite(join(root,'current'),source)
    const reference = runSuite(join(root,'reference'),referenceSource(task))
    const original = runSuite(join(root,'original'),task.source)
    const alternative = runSuite(join(root,'alternative'),alternativeSource(task))
    const inconclusive = current.assertions || reference.assertions ||
      [current,reference,original,alternative].some(r=>r.otherFailures || r.skipped || !(r.passed+r.assertions))
    const result = inconclusive ? 'inconclusive' : !original.assertions ? 'misses-starter'
      : !alternative.assertions ? 'misses-alternative' : 'detects-both'
    console.log(JSON.stringify({result, current, reference, original, alternative},null,2))
    return inconclusive ? 2 : result === 'detects-both' ? 0 : 1
  })
}

function execute([action, id, path, ...extra]) {
  if (!id && action === 'validate') { scratch(validate); return 0 }
  if (!id && action === 'list') {
    for (const t of [...tasks.values()].sort((a,b)=>a.id.slice(1)-b.id.slice(1))) {
      console.log(t.id, t.ticket)
    }
    return 0
  }
  if (!tasks.has(id) || !path || extra.length) throw Error(
    'Usage: node evaluations/trial.mjs validate | list | prepare T01 NEW_DIR | check T01 DIR | strength T01 DIR')
  const task = tasks.get(id)
  const folder = resolve(path)
  if (action === 'prepare') {
    prepare(task,folder)
    console.log(prompt(task))
    return 0
  }
  if (action === 'strength') return strength(task,folder)
  if (action === 'check') {
    const results = worker('check-worker.mjs', [id,folder], folder)
    for (const [i, r] of results.entries()) {
      console.log(i ? 'Hidden ' + i : 'Control',r.result.toUpperCase(),r.detail ?? '')
    }
    return results.some(r=>r.result==='error') ? 2 : results.some(r=>r.result==='mismatch') ? 1 : 0
  }
  throw Error('Unknown action')
}

try { process.exitCode = execute(process.argv.slice(2)) }
catch (err) { console.error(err.message); process.exitCode = 2 }
