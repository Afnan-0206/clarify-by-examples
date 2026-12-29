import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const cli=fileURLToPath(new URL('./review-intent.mjs',import.meta.url))
const contract=JSON.parse(readFileSync(new URL('../examples/contracts/orders.export.1.json',import.meta.url),'utf8'))
function fixture(t) {
  const cwd=mkdtempSync(join(tmpdir(),'intent review '))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const dir=join(cwd,'examples','contracts')
  mkdirSync(dir,{recursive:true})
  const file=join(dir,'rule.json')
  writeFileSync(file,JSON.stringify(contract))
  const run=(...args)=>{
    const result=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:10000})
    assert.ifError(result.error)
    return result
  }
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']})
  return {cwd,dir,file,run,git}
}
test('review command returns explicit passed, blocked, review and invalid exit codes',t=>{
  const {cwd,dir,file,run}=fixture(t)
  const empty=join(cwd,'empty')
  mkdirSync(empty)
  const good=run('--directories',dir,dir)
  assert.equal(good.status,0,good.stderr)
  assert.equal(JSON.parse(good.stdout).status,'passed')
  assert.equal(run('--directories',dir,empty).status,1)
  assert.equal(run('--directories',empty,dir).status,3)
  writeFileSync(file,'PRIVATE_MARKER')
  const bad=run('--directories',dir,dir)
  assert.equal(bad.status,2)
  assert.doesNotMatch(bad.stderr,/PRIVATE_MARKER/)
  assert.equal(run().status,2)
})
test('Git base replay uses the immutable committed fixture rather than working tree',t=>{
  const {dir,file,run,git}=fixture(t)
  git('init','-q')
  git('config','user.name','Test')
  git('config','user.email','test@example.invalid')
  git('add','.')
  git('commit','-qm','baseline')
  const sha=git('rev-parse','HEAD').trim()
  assert.equal(run('--git-base',sha,dir).status,0)
  const altered=structuredClone(contract)
  altered.cases[0].expected=[]
  writeFileSync(file,JSON.stringify(altered))
  const result=run('--git-base',sha,dir)
  assert.equal(result.status,1,result.stderr)
  const report=JSON.parse(result.stdout)
  assert.ok(report.findings.some(item=>item.kind==='history-rewritten'))
  assert.equal(report.verification[0].status,'passed')
  assert.equal(run('--git-base','HEAD',dir).status,2)
})
