// Replay the PR base's expectations even when the proposed fixtures change.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'
import { regression } from '../skills/clarify-by-example/scripts/regression.mjs'
import { exportIds } from '../skills/clarify-by-example/examples/export.mjs'
import { contactIds } from '../skills/clarify-by-example/examples/contacts.mjs'

const sha = process.argv[2]
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Expected full base commit SHA')
const adapters = [
  ['export.json', exportIds],
  ['contacts.json', contactIds]
]

const dir = mkdtempSync(join(tmpdir(),'base-rule-'))
after(() => rmSync(dir,{recursive:true,force:true}))
for (const [name, action] of adapters) {
  const file = 'skills/clarify-by-example/examples/' + name
  if (!execFileSync('git',['ls-tree',sha,'--',file]).length) {
    console.log(name + ': New fixture. Review the initial expectations in the diff.')
    continue
  }
  const path = join(dir,name)
  writeFileSync(path,execFileSync('git',['show',sha + ':' + file]))
  try {
    regression(path,action)
  } catch (error) {
    // Parser errors may contain excerpts of the historical fixture. Never log them.
    const reason = error instanceof SyntaxError ? 'malformed JSON' : 'invalid decision'
    console.error('Invalid base decision in ' + file + ': ' + reason)
    process.exitCode = 1
  }
}
