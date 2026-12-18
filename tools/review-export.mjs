// Replay the PR base's expectations even when the proposed fixtures change.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'
import { regression } from '../skills/clarify-by-example/scripts/regression.mjs'
import { exportIds } from '../skills/clarify-by-example/examples/export.mjs'

const sha = process.argv[2]
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Expected full base commit SHA')
const file = 'skills/clarify-by-example/examples/export.json'
const object = sha + ':' + file
// The very first PR adding this example has no earlier rule to replay.
if (!execFileSync('git',['ls-tree',sha,'--',file]).length) {
  console.log('New fixture. Review the initial expectations in the diff.')
} else {
  const dir = mkdtempSync(join(tmpdir(),'base-rule-'))
  after(() => rmSync(dir,{recursive:true,force:true}))
  const path = join(dir,'base.json')
  writeFileSync(path,execFileSync('git',['show',object]))
  regression(path,exportIds)
}
