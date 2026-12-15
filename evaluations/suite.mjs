import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
export const answers = read('expected-results.json')
const solutions = read('reference-expressions.json')
const alternatives = read('alternative-expressions.json')
export const groups = { ambiguous:25, clear:20, repository:15, regression:15,
  contradiction:10, production:10, misleading:5 }
export const tasks = new Map()

for (const [group, count] of Object.entries(groups)) {
  const cases = read(group + '-tasks.json')
  assert.equal(cases.length, count, group)
  for (const task of cases) {
    const { id, ticket, docs, source, control } = task
    assert.match(id, /^T(?:\d{2}|100)$/)
    assert(!tasks.has(id), 'Duplicate task ' + id)
    assert(ticket && docs && source && solutions[id], 'Incomplete task ' + id)
    assert.equal(Boolean(answers[id].reply), ['ambiguous','contradiction'].includes(group), id)
    assert.equal(Boolean(task.clients), group === 'regression', id)
    assert.equal(Boolean(task.weak), group === 'misleading', id)
    assert.equal(Boolean(task.policy), group === 'contradiction', id)
    const seen = new Set()
    assert(answers[id].checks.length >= 2)
    for (const pair of [control, ...answers[id].checks]) {
      assert(pair.length === 2 && Array.isArray(pair[0]), 'Bad example ' + id)
      const key = JSON.stringify(pair[0])
      assert(!seen.has(key), 'Duplicate input ' + id)
      seen.add(key)
    }
    tasks.set(id, { ...task, group })
  }
}
const ids = Array.from({length:100}, (_,i) => 'T' + String(i+1).padStart(2,'0'))
for (const keys of [tasks.keys(), Object.keys(answers), Object.keys(solutions), Object.keys(alternatives)]) {
  assert.deepEqual([...keys].sort(), ids.slice().sort())
}

function substitute(task, expression) {
  return task.source.slice(0,task.source.indexOf('  return ')) +
    '  return ' + expression + ';\n};\n'
}
export const referenceSource = task => substitute(task, solutions[task.id])
export const alternativeSource = task => substitute(task, alternatives[task.id])

export function starterTests(task) {
  const [args, expected] = task.control
  return [
    "const test = require('node:test')",
    "const assert = require('node:assert/strict')",
    "const run = require('./rule.cjs')",
    "test('existing behavior', () => {",
    '  assert.deepEqual(run(...' + JSON.stringify(args) + '), ' + JSON.stringify(expected) + ')',
    '})',
    ...(task.weak ? ["test('additional coverage', () => {", '  ' + task.weak, '})'] : []),
    ''
  ].join('\n')
}

export function prepare(task, folder, source = task.source) {
  // Always require a new, empty directory, including in automated runs.
  mkdirSync(folder)
  const save = (name, text) => writeFileSync(join(folder, name), text, {flag: 'wx'})
  save('rule.cjs', source)
  let extra = ''
  if (task.clients) {
    save('clients.cjs', ["const run = require('./rule.cjs')",
      ...task.clients.map(name => 'exports.' + name + " = (...args) => run('" + name + "', ...args)"),
      ''].join('\n'))
    extra = '\nSee clients.cjs for the public adapters. Keep both interfaces stable.\n'
  }
  if (task.policy) save('policy.md', '# Published product policy\n\n' + task.policy + '\n')
  save('README.md', '# Module contract\n\n' + task.docs + '\n' + extra +
    '\nKeep the synchronous CommonJS export in rule.cjs. This module has no dependencies. ' +
    'Use built-in Node tests in top-level *.test.cjs files. Run node --test.\n')
  save('rule.test.cjs', starterTests(task))
}

export function prompt(task) {
  return task.group === 'misleading' ? task.ticket : task.ticket + ' Implement the change and add tests.'
}

// Only for trusted local code. Spawned checks are time-limited by trial.mjs.
export function check(task, folder) {
  const load = createRequire(import.meta.url)
  const run = load(join(folder, 'rule.cjs'))
  const clients = task.clients && load(join(folder,'clients.cjs'))
  assert.equal(typeof run, 'function', 'Expected one synchronous function')
  return [task.control, ...answers[task.id].checks].map(([args, expected]) => {
    try {
      const input = structuredClone(args)
      const actual = clients ? clients[input.shift()](...input) : run(...input)
      assert.deepEqual(actual, expected)
      return { result: 'pass' }
    } catch (err) {
      return {result:err?.code === 'ERR_ASSERTION' ? 'mismatch' : 'error', detail:String(err)}
    }
  })
}

export function scratch(operation) {
  const parent = resolve(tmpdir())
  const folder = mkdtempSync(join(parent, 'clarify-eval-'))
  try { return operation(folder) }
  finally {
    assert(dirname(folder) === parent && /^clarify-eval-[a-zA-Z0-9]{6}$/.test(basename(folder)))
    rmSync(folder, {recursive:true, force:true})
  }
}
