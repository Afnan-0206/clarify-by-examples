import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { planTarget } from './target.mjs'
import { sourceInfo, receiptName } from './inventory.mjs'
import { installationStatus } from './status.mjs'
import { installSkill } from './install.mjs'
import { updateSkill } from './update.mjs'
import { restoreSkill } from './restore.mjs'

const cli=fileURLToPath(new URL('../restore-skill.mjs',import.meta.url))
function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'clarify restore '))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const source=join(root,'source')
  mkdirSync(source)
  const version=value=>writeFileSync(join(source,'SKILL.md'),'---\nname: clarify-by-example\nmetadata:\n  version: "'+value+'"\n---\nExample '+value+'\n')
  version('1.0.0')
  mkdirSync(join(source,'references'))
  writeFileSync(join(source,'references','rule.md'),'initial rule')
  const plan=planTarget({agent:'codex',scope:'project',projectRoot:root})
  installSkill(plan,source)
  version('1.1.0')
  writeFileSync(join(source,'references','rule.md'),'new rule')
  const {backup}=updateSkill(plan,source)
  const backupId=basename(dirname(backup))
  const old=sourceInfo(backup),current=sourceInfo(plan.target)
  const listBackups=()=>readdirSync(join(root,'.clarify-backups')).sort()
  return {root,source,plan,backup,backupId,old,current,listBackups}
}
function verifyCopy(path,expected) {
  assert.equal(sourceInfo(path).digest,expected.digest)
  const receipt=JSON.parse(readFileSync(join(path,receiptName),'utf8'))
  assert.equal(receipt.digest,expected.digest)
  assert.equal(receipt.version,expected.version)
}
function noStage(plan) {
  assert.equal(readdirSync(plan.parent).some(name=>name.startsWith('.clarify-stage-')),false)
}
function linkOrSkip(t,target,path,type) {
  try { symlinkSync(target,path,type);return true }
  catch(error) {
    if(['EPERM','EACCES','ENOSYS'].includes(error.code)) {
      t.skip('Symlink creation unavailable')
      return false
    }
    throw error
  }
}

test('preview is read-only; restore preserves both copies and can reverse the operation',t=>{
  const {plan,backup,backupId,old,current,listBackups}=fixture(t)
  const before=listBackups()
  assert.deepEqual(restoreSkill(plan,backupId),{
    action:'would-restore',target:plan.target,selectedBackup:backup,version:old.version,currentVersion:current.version
  })
  assert.deepEqual(listBackups(),before)
  verifyCopy(plan.target,current);verifyCopy(backup,old);noStage(plan)
  const result=restoreSkill(plan,backupId,{dryRun:false})
  assert.equal(result.action,'restored')
  assert.equal(listBackups().length,before.length+1)
  verifyCopy(plan.target,old)
  verifyCopy(backup,old)
  verifyCopy(result.retainedBackup,current)
  assert.equal(installationStatus(plan,old).state,'current')
  noStage(plan)
  const after=listBackups()
  assert.equal(restoreSkill(plan,backupId,{dryRun:false}).action,'unchanged')
  assert.deepEqual(listBackups(),after)
  const reverse=restoreSkill(plan,basename(dirname(result.retainedBackup)),{dryRun:false})
  verifyCopy(plan.target,current)
  verifyCopy(reverse.retainedBackup,old)
})

test('missing target can be recovered; preview does not create an installation path',t=>{
  const {root,plan,backup,backupId,old,listBackups}=fixture(t)
  rmSync(join(root,'.agents'),{recursive:true})
  const before=listBackups()
  const preview=restoreSkill(plan,backupId)
  assert.equal(preview.currentVersion,null)
  assert.equal(preview.action,'would-restore')
  assert.equal(existsSync(plan.parent),false)
  const result=restoreSkill(plan,backupId,{dryRun:false})
  assert.equal(result.retainedBackup,null)
  verifyCopy(plan.target,old);verifyCopy(backup,old)
  assert.deepEqual(listBackups(),before)
})

test('selects a generated identifier only and refuses another installation root',t=>{
  const {root,plan,backup,backupId,old,current,listBackups}=fixture(t)
  const before=listBackups()
  for(const id of [undefined,'latest','../'+backupId,backup,backupId+'/../',backupId+'\\', backupId+'\n', 'skill-XXXXXXx','skill-000000']) {
    assert.throws(()=>restoreSkill(plan,id,{dryRun:false}))
  }
  const other=join(root,'different-scope')
  mkdirSync(other)
  const otherPlan=planTarget({agent:'codex',scope:'project',projectRoot:other})
  assert.throws(()=>restoreSkill(otherPlan,backupId,{dryRun:false}))
  assert.equal(existsSync(otherPlan.parent),false)
  assert.deepEqual(listBackups(),before)
  verifyCopy(plan.target,current);verifyCopy(backup,old)
})

test('refuses edited or unmanaged active content and a malformed active receipt',t=>{
  const {plan,backup,backupId,old,listBackups}=fixture(t)
  const before=listBackups()
  const rule=join(plan.target,'references','rule.md')
  const previous=readFileSync(rule)
  writeFileSync(rule,'local user edits')
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),/unchanged installer-managed/)
  assert.equal(readFileSync(rule,'utf8'),'local user edits')
  writeFileSync(rule,previous)
  const receipt=join(plan.target,receiptName)
  writeFileSync(receipt,'BAD_PRIVATE_MARKER')
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),error=>{
    assert.doesNotMatch(error.message,/BAD_PRIVATE_MARKER/)
    return /unchanged installer-managed/.test(error.message)
  })
  rmSync(receipt)
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),/unchanged installer-managed/)
  assert.equal(existsSync(receipt),false)
  verifyCopy(backup,old);assert.deepEqual(listBackups(),before);noStage(plan)
})

test('refuses a modified, malformed or missing backup receipt',t=>{
  const {plan,backup,backupId,current,listBackups}=fixture(t)
  const before=listBackups()
  const rule=join(backup,'references','rule.md')
  const original=readFileSync(rule)
  writeFileSync(rule,'changed backup')
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),/unchanged installer-managed/)
  writeFileSync(rule,original)
  const receipt=join(backup,receiptName)
  writeFileSync(receipt,'null')
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),/unchanged installer-managed/)
  rmSync(receipt)
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}),/unchanged installer-managed/)
  verifyCopy(plan.target,current);assert.deepEqual(listBackups(),before);noStage(plan)
})

test('refuses links in backup ancestor, selected backup leaf, and receipt',t=>{
  const {root,plan,backup,backupId,current}=fixture(t)
  const backups=join(root,'.clarify-backups')
  const displaced=join(root,'moved-backups')
  renameSync(backups,displaced)
  if(!linkOrSkip(t,displaced,backups,'junction')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  rmSync(backups);renameSync(displaced,backups)
  const selectedParent=dirname(backup)
  const movedParent=join(root,'moved-selected-parent')
  renameSync(selectedParent,movedParent)
  if(!linkOrSkip(t,movedParent,selectedParent,'junction')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  rmSync(selectedParent);renameSync(movedParent,selectedParent)
  const moved=join(root,'moved-skill')
  renameSync(backup,moved)
  if(!linkOrSkip(t,moved,backup,'junction')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  rmSync(backup);renameSync(moved,backup)
  const receipt=join(backup,receiptName)
  const realReceipt=join(root,'receipt.json')
  renameSync(receipt,realReceipt)
  if(!linkOrSkip(t,realReceipt,receipt,'file')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  assert.equal(existsSync(realReceipt),true)
  verifyCopy(plan.target,current);noStage(plan)
})

test('refuses links in active target ancestors and nested skill files',t=>{
  const {root,plan,backup,backupId,old,current}=fixture(t)
  const dir=join(root,'.agents')
  const moved=join(root,'moved-agents')
  renameSync(dir,moved)
  if(!linkOrSkip(t,moved,dir,'junction')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  rmSync(dir);renameSync(moved,dir)
  const rule=join(plan.target,'references','rule.md')
  const other=join(root,'other.txt')
  renameSync(rule,other)
  if(!linkOrSkip(t,other,rule,'file')) return
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false}))
  rmSync(rule);renameSync(other,rule)
  verifyCopy(plan.target,current);verifyCopy(backup,old);noStage(plan)
})

test('failed activation rolls the original copy back without consuming the backup',t=>{
  const {plan,backup,backupId,old,current,listBackups}=fixture(t)
  const before=listBackups()
  let calls=0
  const move=(from,to)=>{
    if(++calls===2) throw new Error('synthetic activation failure')
    renameSync(from,to)
  }
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false,move}),/synthetic activation failure/)
  assert.equal(calls,3)
  verifyCopy(plan.target,current);verifyCopy(backup,old)
  assert.deepEqual(listBackups(),before);noStage(plan)
})

test('rollback refuses a newly occupied target and retains the original safely',t=>{
  const {root,plan,backup,backupId,old,current,listBackups}=fixture(t)
  const before=listBackups()
  const move=(from,to)=>{
    if(basename(from).startsWith('.clarify-stage-')) {
      mkdirSync(to)
      writeFileSync(join(to,'local.txt'),'new user content')
      throw new Error('synthetic activation failure')
    }
    renameSync(from,to)
  }
  assert.throws(()=>restoreSkill(plan,backupId,{dryRun:false,move}),/previous installation retained at/)
  assert.equal(readFileSync(join(plan.target,'local.txt'),'utf8'),'new user content')
  const fresh=listBackups().filter(id=>!before.includes(id))
  assert.equal(fresh.length,1)
  verifyCopy(join(root,'.clarify-backups',fresh[0],'clarify-by-example'),current)
  verifyCopy(backup,old);noStage(plan)
})

test('standalone CLI previews by default, rejects ambiguous options, applies explicitly',t=>{
  const {root,plan,backupId,old,current,listBackups}=fixture(t)
  const flags=['--agent','codex','--scope','project','--project-root',root,'--backup',backupId]
  const run=(...args)=>{
    const p=spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',timeout:15000})
    assert.ifError(p.error)
    return p
  }
  const before=listBackups()
  for(const suffix of [[],['--dry-run']]) {
    const p=run(...flags,...suffix)
    assert.equal(p.status,0,p.stderr)
    assert.equal(JSON.parse(p.stdout).action,'would-restore')
  }
  assert.equal(run(...flags,'--dry-run','--apply').status,1)
  assert.equal(run(...flags,'--backup',backupId).status,1)
  assert.equal(run('--agent','codex','--scope','user','--project-root',root,'--backup',backupId).status,1)
  assert.equal(run('--help').status,0)
  verifyCopy(plan.target,current);assert.deepEqual(listBackups(),before)
  const p=run(...flags,'--apply')
  assert.equal(p.status,0,p.stderr)
  assert.equal(JSON.parse(p.stdout).action,'restored')
  verifyCopy(plan.target,old)
  assert.equal(listBackups().length,before.length+1)
})
