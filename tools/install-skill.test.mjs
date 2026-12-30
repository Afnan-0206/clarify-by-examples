import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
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
