import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, symlinkSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { planTarget } from './target.mjs'
import { sourceInfo, receiptName } from './inventory.mjs'
import { installationStatus } from './status.mjs'
import { installSkill } from './install.mjs'
import { updateSkill } from './update.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'clarify install '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const source=join(root,'source')
  mkdirSync(source)
  const version=value=>writeFileSync(join(source,'SKILL.md'),'---\nname: clarify-by-example\nmetadata:\n  version: "'+value+'"\n---\nExample\n')
  version('1.0.0')
  mkdirSync(join(source,'references'))
  writeFileSync(join(source,'references','rule.md'),'rule')
  const plan=planTarget({agent:'codex',scope:'project',projectRoot:root})
  return {root,source,version,plan}
}
test('scope mapping and dry run are explicit and do not create files',t=>{
  const {root,source,plan}=fixture(t)
  assert.equal(plan.target,join(root,'.agents','skills','clarify-by-example'))
  assert.equal(planTarget({agent:'claude-code',scope:'user',home:root}).target,join(root,'.claude','skills','clarify-by-example'))
  assert.throws(()=>planTarget({agent:'cursor',scope:'user',home:root}))
  assert.throws(()=>planTarget({agent:'unknown',scope:'project',projectRoot:root}))
  assert.equal(installSkill(plan,source,{dryRun:true}).action,'would-install')
  assert.equal(existsSync(plan.parent),false)
})
test('install verifies inventory and leaves current content untouched',t=>{
  const {source,plan}=fixture(t)
  assert.equal(installSkill(plan,source).action,'installed')
  assert.equal(sourceInfo(plan.target).digest,sourceInfo(source).digest)
  assert.equal(installSkill(plan,source).action,'unchanged')
  assert.equal(installationStatus(plan,sourceInfo(source)).state,'current')
  writeFileSync(join(plan.target,'references','rule.md'),'local edits')
  assert.equal(installationStatus(plan,sourceInfo(source)).state,'modified')
  assert.throws(()=>installSkill(plan,source))
  assert.throws(()=>updateSkill(plan,source))
  assert.equal(readFileSync(join(plan.target,'references','rule.md'),'utf8'),'local edits')
})
test('update requires a newer version, keeps backup and does not change dry runs',t=>{
  const {source,plan,version,root}=fixture(t)
  installSkill(plan,source)
  version('0.9.0')
  assert.throws(()=>updateSkill(plan,source))
  version('1.1.0')
  assert.equal(updateSkill(plan,source,{dryRun:true}).action,'would-update')
  assert.equal(sourceInfo(plan.target).version,'1.0.0')
  assert.equal(existsSync(join(root,'.clarify-backups')),false)
  const result=updateSkill(plan,source)
  assert.equal(result.action,'updated')
  assert.equal(sourceInfo(plan.target).version,'1.1.0')
  assert.equal(sourceInfo(result.backup).version,'1.0.0')
  assert.equal(installationStatus(plan,sourceInfo(source)).state,'current')
})
test('missing, malformed or unmanaged receipts cannot be used to overwrite files',t=>{
  const {source,plan,version}=fixture(t)
  installSkill(plan,source)
  version('1.1.0')
  const receipt=join(plan.target,receiptName)
  writeFileSync(receipt,'null')
  assert.equal(installationStatus(plan,sourceInfo(source)).state,'modified')
  assert.throws(()=>updateSkill(plan,source))
  rmSync(receipt)
  assert.equal(installationStatus(plan,sourceInfo(source)).state,'unmanaged')
  assert.throws(()=>updateSkill(plan,source))
})
test('installer refuses symlinked destination ancestors',t=>{
  const {root,source,plan}=fixture(t)
  const other=join(root,'other')
  mkdirSync(other)
  try { symlinkSync(other,join(root,'.agents'),'junction') }
  catch(error) { if(['EPERM','EACCES'].includes(error.code)) return t.skip('Symlink creation unavailable');throw error }
  assert.throws(()=>installSkill(plan,source))
  assert.equal(existsSync(join(other,'skills')),false)
})
