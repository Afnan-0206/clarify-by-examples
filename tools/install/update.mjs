import { mkdtempSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { sourceInfo } from './inventory.mjs'
import { installationStatus } from './status.mjs'
import { stageSkill } from './stage.mjs'
import { safeDirectory } from './target.mjs'

export function updateSkill(plan,sourceDir,{dryRun=false}={}) {
  const source=sourceInfo(sourceDir)
  const before=installationStatus(plan,source)
  if(before.state==='current') return {action:'unchanged',version:source.version,target:plan.target}
  if(before.state!=='different') throw new Error('Only unchanged installer-managed copies can be updated')
  const parts=version=>version.split('.').map(Number)
  const oldParts=parts(before.version),newParts=parts(source.version)
  const difference=newParts.findIndex((value,i)=>value!==oldParts[i])
  if(difference<0 || newParts[difference]<oldParts[difference]) throw new Error('Update requires a strictly newer version')
  if(dryRun) return {action:'would-update',version:source.version,target:plan.target}
  const staging=stageSkill(plan,sourceDir,source)
  let backupRoot,backup,moved=false,completed=false
  try {
    // Keep backup outside assistant discovery directories to avoid duplicate activation.
    const backups=safeDirectory(plan.root,['.clarify-backups'],{create:true})
    backupRoot=mkdtempSync(join(backups,'skill-'))
    backup=join(backupRoot,'clarify-by-example')
    const current=installationStatus(plan,source)
    if(current.state!=='different' || current.version!==before.version) throw new Error('Installation changed during update')
    renameSync(plan.target,backup)
    moved=true
    renameSync(staging,plan.target)
    completed=true
    return {action:'updated',version:source.version,target:plan.target,backup}
  } catch(error) {
    if(moved && !completed) {
      try { renameSync(backup,plan.target); moved=false }
      catch { throw new Error('Restore failed; original installation is retained at '+backup) }
    }
    throw error
  } finally {
    rmSync(staging,{recursive:true,force:true})
    if(backupRoot && !moved && !completed) rmSync(backupRoot,{recursive:true,force:true})
  }
}
