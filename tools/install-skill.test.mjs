import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const cli=fileURLToPath(new URL('./install-skill.mjs',import.meta.url))
test('installer is callable from a clean project with spaces in its path',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'clarify project '))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const run=(...args)=>{
    const result=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:15000})
    assert.ifError(result.error)
    return result
  }
  const flags=['--agent','codex','--scope','project']
  const status=run('status',...flags)
  assert.equal(status.status,0,status.stderr)
  assert.equal(JSON.parse(status.stdout).state,'missing')
  assert.equal(run('install',...flags,'--dry-run').status,0)
  assert.equal(existsSync(join(cwd,'.agents')),false)
  assert.equal(run('install',...flags).status,0)
  assert.equal(JSON.parse(run('status',...flags).stdout).state,'current')
  assert.equal(run('install','--agent','codex').status,1)
  assert.equal(run('status',...flags,'--bogus').status,1)
  assert.equal(run('--help').status,0)
})

test('doctor checks explicit project and fake user home from the CLI without writing',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'clarify doctor '))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const home=join(cwd,'home')
  const project=join(cwd,'project with spaces')
  mkdirSync(home)
  mkdirSync(project)
  const run=(...args)=>{
    const result=spawnSync(process.execPath,[cli,...args],{cwd,env:{...process.env,HOME:home,USERPROFILE:home},encoding:'utf8',timeout:15000})
    assert.ifError(result.error)
    return result
  }
  const flags=['--agent','codex','--project-root',project]
  const result=run('doctor',...flags)
  assert.equal(result.status,0,result.stderr)
  const report=JSON.parse(result.stdout)
  assert.deepEqual(report.warnings,['not-installed'])
  assert.equal(report.scopes.project.target,join(project,'.agents','skills','clarify-by-example'))
  assert.equal(report.scopes.user.target,join(home,'.agents','skills','clarify-by-example'))
  assert.equal(existsSync(join(project,'.agents')),false)
  assert.equal(existsSync(join(home,'.agents')),false)
  assert.equal(run('doctor',...flags,'--scope','project').status,1)
  assert.equal(run('doctor',...flags,'--dry-run').status,1)
  assert.equal(run('doctor','--agent','unknown').status,1)
})
