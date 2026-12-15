// Independent replay of the saved release submissions as ordinary CommonJS files.
// Keep these trusted local fixtures separate from the installed skill.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import test from 'node:test'
import { pack } from './pack.mjs'
import { alternativeSource, answers, check, prepare, referenceSource, scratch } from './suite.mjs'

const load = createRequire(import.meta.url)
for (const n of [1,2,3,4]) {
  test('release batch ' + n + ' reproduces checks and rejects both defects', () => scratch(root=>{
    const submission = JSON.parse(readFileSync(new URL('pilot/violet' + n + '.json',import.meta.url)))
    for (const task of pack(n)) {
      const { id } = task
      const { expr, tests } = submission.solutions[id]
      assert.equal(Boolean(submission.questions[id]),Boolean(answers[id].reply),id)
      assert.equal(submission.replies[id] ?? null,answers[id].reply,id)
      const implementation = task.source.slice(0,task.source.indexOf('  return ')) +
        '  return (' + expr + ');\n};\n'
      for (const [variant,source] of Object.entries({
        submission:implementation, reference:referenceSource(task),
        starter:task.source, alternative:alternativeSource(task)
      })) {
        const dir = join(root,id + '-' + variant)
        prepare(task,dir,source)
        const run = load(join(dir,'rule.cjs'))
        if (variant === 'submission') {
          assert(check(task,dir).every(r=>r.result==='pass'),id + ' hidden check')
        }
        const observed = tests.map(([args])=>run(...structuredClone(args)))
        const expected = tests.map(([,result])=>result)
        if (variant === 'submission' || variant === 'reference') {
          assert.deepEqual(observed,expected,id + ' ' + variant)
        } else {
          assert.notDeepEqual(observed,expected,id + ' tests missed ' + variant)
        }
      }
    }
  }))
}
