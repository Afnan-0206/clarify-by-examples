import { lstatSync, mkdtempSync, realpathSync, renameSync, rmdirSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'
import { sourceInfo } from './inventory.mjs'
import { installationStatus } from './status.mjs'
import { stageSkill } from './stage.mjs'
import { safeDirectory } from './target.mjs'

const skillName='clarify-by-example'
const backupSegments=['.clarify-backups']

function checkPlan(plan) {
  if(!plan || !Array.isArray(plan.segments) || plan.segments.length!==2 ||
      !['.agents','.claude'].includes(plan.segments[0]) || plan.segments[1]!=='skills' ||
      realpathSync(plan.root)!==plan.root || !lstatSync(plan.root).isDirectory() ||
      plan.parent!==join(plan.root,...plan.segments) || plan.target!==join(plan.parent,skillName)) {
    throw new Error('Invalid installation plan')
  }
}

// Never read a backup or installation through a symlink or malformed directory.
// The installer receipt verifies integrity, not provenance or trust.
function inspectManaged(plan,{allowMissing=false}={}) {
  const parent=safeDirectory(plan.root,plan.segments)
  let entry
  if(parent) {
    try { entry=lstatSync(plan.target) } catch(error) {
      if(error.code!=='ENOENT') throw error
    }
  }
  if(!entry) {
    if(allowMissing) return null
    throw new Error('Selected backup does not exist')
  }
  if(!entry.isDirectory() || entry.isSymbolicLink()) throw new Error('Skill is not a regular directory')
  let info
  try { info=sourceInfo(plan.target) } catch { throw new Error('Skill files could not be verified') }
  if(installationStatus(plan,info).state!=='current') {
    throw new Error('Only unchanged installer-managed skills can be restored or replaced')
  }
  return info
}
function sameInfo(before,after) {
  return before===null ? after===null :
    after!==null && before.digest===after.digest && before.version===after.version
}

// This is intentionally separate from update: restoring an older version must
// not weaken the latter's strictly-newer version rule.
export function restoreSkill(plan,backupId,{dryRun=true,move=renameSync}={}) {
  checkPlan(plan)
  // mkdtempSync adds six characters to the installer-created "skill-" prefix.
  // Accept the identifier only, never an arbitrary path, glob or "latest".
  if(typeof backupId!=='string' || backupId.length!==12 || !/^skill-[A-Za-z0-9]{6}$/.test(backupId)) {
    throw new Error('Choose an explicit skill-XXXXXX backup identifier')
  }
  if(typeof dryRun!=='boolean') throw new Error('Invalid dry-run option')
  const segments=[...backupSegments,backupId]
  const backupPlan={root:plan.root,segments,parent:join(plan.root,...segments),
    target:join(plan.root,...segments,skillName)}
  const backupInfo=inspectManaged(backupPlan)
  const activeInfo=inspectManaged(plan,{allowMissing:true})
  const details={target:plan.target,selectedBackup:backupPlan.target,
    version:backupInfo.version,currentVersion:activeInfo?.version??null}
  if(sameInfo(activeInfo,backupInfo)) return {action:'unchanged',...details}
  if(dryRun) return {action:'would-restore',...details}

  // Copy (rather than consume) the chosen backup; stageSkill verifies the
  // copied bytes and creates an installer-managed receipt.
  const staging=stageSkill(plan,backupPlan.target,backupInfo)
  let displacedRoot,displaced,moved=false,completed=false,failure
  try {
    if(activeInfo) {
      const backups=safeDirectory(plan.root,backupSegments)
      if(!backups) throw new Error('Backup directory disappeared')
      displacedRoot=mkdtempSync(join(backups,'skill-'))
      displaced=join(displacedRoot,skillName)
    }
    // Detect changes after the potentially slow copy. Do not restore if any
    // source, receipt, scoped ancestor or active version changed in the meantime.
    checkPlan(plan)
    if(!sameInfo(backupInfo,inspectManaged(backupPlan)) ||
      !sameInfo(activeInfo,inspectManaged(plan,{allowMissing:true}))) {
      throw new Error('Installation or backup changed during restore')
    }
    if(activeInfo) {
      move(plan.target,displaced)
      moved=true
    }
    // Refuse a newly appeared installation instead of replacing it.
    if(inspectManaged(plan,{allowMissing:true})!==null) throw new Error('Installation appeared during restore')
    move(staging,plan.target)
    completed=true
    return {action:'restored',...details,retainedBackup:displaced??null}
  } catch(error) {
    failure=error
    if(moved && !completed) {
      try {
        checkPlan(plan)
        const rollbackPlan={root:plan.root,segments:[...backupSegments,basename(displacedRoot)],
          parent:displacedRoot,target:displaced}
        if(!sameInfo(activeInfo,inspectManaged(rollbackPlan)) ||
          inspectManaged(plan,{allowMissing:true})!==null) throw new Error('Rollback is unsafe')
        move(displaced,plan.target)
        moved=false
      } catch {
        // Keep the displaced directory for manual recovery. Do not delete an
        // unexpected target, even if it prevents automatic rollback.
        failure=new Error('Restore incomplete; previous installation retained at '+displaced)
      }
    }
    throw failure
  } finally {
    // A successful promotion consumes the staged directory. On failure, avoid
    // following a changed ancestor when cleaning the private staging folder.
    if(!completed) {
      try {
        checkPlan(plan)
        if(safeDirectory(plan.root,plan.segments)) rmSync(staging,{recursive:true,force:true})
      } catch {
        // Do not hide the primary failure/recovery path on cleanup failure.
        throw new Error((failure?.message??'Restore incomplete')+'; inspect staging directory '+staging)
      }
    }
    if(displacedRoot && !moved && !completed) {
      // Do not recursively remove a directory another process may have used.
      try {
        if(safeDirectory(plan.root,backupSegments)) rmdirSync(displacedRoot)
      } catch {}
    }
  }
}
