import { planTarget } from './target.mjs'
import { sourceInfo } from './inventory.mjs'
import { installationStatus } from './status.mjs'

/**
 * Inspect supported scopes without creating directories or changing installed files.
 * File presence, even if current, cannot establish which skill an assistant loads.
 */
export function doctorSkill({agent,projectRoot,home},sourceDir) {
  const source=sourceInfo(sourceDir)
  const project=planTarget({agent,scope:'project',projectRoot})
  const inspect=plan=>{
    try { return {target:plan.target,...installationStatus(plan,source)} }
    catch { return {target:plan.target,state:'unavailable'} }
  }
  const scopes={project:inspect(project)}
  if(['codex','claude-code'].includes(agent)) {
    let user
    try { user=planTarget({agent,scope:'user',home}) } catch {}
    scopes.user=user?inspect(user):{state:'unavailable'}
  } else scopes.user={state:'not-applicable'}

  const present=entry=>['current','different','modified','unmanaged'].includes(entry.state)
  const duplicate=present(scopes.project) && present(scopes.user) &&
    scopes.project.target!==scopes.user.target
  const warnings=[]
  if(duplicate) warnings.push('multiple-installations')
  for(const [scope,entry] of Object.entries(scopes)) {
    if(['different','modified','unmanaged','unsafe','unavailable'].includes(entry.state)) {
      warnings.push(scope+'-'+entry.state)
    }
  }
  if(scopes.project.state==='missing' &&
      ['missing','not-applicable'].includes(scopes.user.state)) warnings.push('not-installed')
  return {agent,sourceVersion:source.version,scopes,warnings,activation:'unverified'}
}
