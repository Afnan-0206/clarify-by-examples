import { renameSync, rmSync } from 'node:fs'
import { sourceInfo } from './inventory.mjs'
import { installationStatus } from './status.mjs'
import { stageSkill } from './stage.mjs'

export function installSkill(plan,sourceDir,{dryRun=false}={}) {
  const source=sourceInfo(sourceDir)
  const before=installationStatus(plan,source)
  if(before.state==='current') return {action:'unchanged',version:source.version,target:plan.target}
  if(before.state!=='missing') throw new Error('Installation exists; inspect status before updating')
  if(dryRun) return {action:'would-install',version:source.version,target:plan.target}
  const staging=stageSkill(plan,sourceDir,source)
  try {
    if(installationStatus(plan,source).state!=='missing') throw new Error('Installation appeared during copy')
    renameSync(staging,plan.target)
  } finally { rmSync(staging,{recursive:true,force:true}) }
  return {action:'installed',version:source.version,target:plan.target}
}
