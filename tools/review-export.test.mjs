import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function checkout(t) {
  const cwd = mkdtempSync(join(tmpdir(),'review-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const skill = 'skills/clarify-by-example'
  const examples = join(cwd,skill,'examples')
  mkdirSync(join(cwd,'tools'))
  for (const path of ['tools/review-export.mjs',skill+'/scripts',skill+'/examples']) {
    cpSync(new URL('../'+path,import.meta.url),join(cwd,path),{recursive:true})
  }
  const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
  git('init','-q')
  function commit() {
    git('add','.')
    git('-c','user.name=Test','-c','user.email=test@example.org','commit','--no-gpg-sign','-qm','fixture')
    return git('rev-parse','HEAD')
  }
  function replay(sha,status) {
    const result = spawnSync(process.execPath,['tools/review-export.mjs',sha],{
      cwd,encoding:'utf8',timeout:15000,env:{...process.env,NODE_TEST_CONTEXT:undefined}
    })
    assert.ifError(result.error)
    const log = result.stdout + result.stderr
    assert.equal(result.status,status,log)
    return {...result,log}
  }
  return {examples,commit,replay}
}

test('changing both the adapter and fixture still breaks the original decision', t => {
  const {examples,commit,replay} = checkout(t)
  const base = commit()
  const {log} = replay(base,0)
  assert.match(log,/orders.export.v1/)
  assert.match(log,/contacts.merge.v1/)
  const path = join(examples,'contacts.json')
  const decision = JSON.parse(readFileSync(path,'utf8'))
  for (const item of decision.cases) item.expected = [item.input.at(-1).id]
  writeFileSync(path,JSON.stringify(decision))
  writeFileSync(join(examples,'contacts.mjs'),'export const contactIds = rows => [rows.at(-1).id]')
  replay(commit(),0)
  const {log:failure} = replay(base,1)
  assert.match(failure,/contacts.merge.v1 \/ Reversed rows/)
  assert.match(failure,/ERR_ASSERTION/)
})

test('missing contacts baseline still enforces export', t => {
  const {examples,commit,replay} = checkout(t)
  rmSync(join(examples,'contacts.json'))
  const base = commit()
  assert.match(replay(base,0).log,/contacts.json: New fixture/)
  writeFileSync(join(examples,'export.mjs'),'export const exportIds = () => []')
  assert.match(replay(base,1).log,/orders.export.v1 \/ Page two/)
})

test('identify malformed historical data without echoing it, even if the current file is valid', t => {
  const {examples,commit,replay} = checkout(t)
  const path = join(examples,'contacts.json')
  const original = readFileSync(path)
  writeFileSync(path,'BADMARK synthetic private text')
  const base = commit()
  writeFileSync(path,original)
  const {stdout,stderr} = replay(base,1)
  for (const stream of [stdout,stderr]) assert.doesNotMatch(stream,/BADMARK|synthetic private text/)
  assert.match(stderr,/Invalid base decision in .*contacts\.json: malformed JSON/)
})

test('identify structurally invalid historical data without echoing it', t => {
  const {examples,commit,replay} = checkout(t)
  const path = join(examples,'contacts.json')
  const original = readFileSync(path)
  writeFileSync(path,JSON.stringify({unexpected:'BADMARK'}))
  const base = commit()
  writeFileSync(path,original)
  const {stdout,stderr} = replay(base,1)
  for (const stream of [stdout,stderr]) assert.doesNotMatch(stream,/BADMARK|malformed JSON/)
  assert.match(stderr,/Invalid base decision in .*contacts\.json: invalid decision/)
})
