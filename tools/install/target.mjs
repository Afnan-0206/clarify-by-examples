import { lstatSync, mkdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const agents=new Map([
  ['codex','.agents'],['claude-code','.claude'],['cursor','.agents'],['github-copilot','.agents']
])
export function planTarget({agent,scope,projectRoot=process.cwd(),home=homedir()}) {
  if (!agents.has(agent)) throw new Error('Unknown assistant')
  if (!['project','user'].includes(scope)) throw new Error('Choose project or user scope')
  if(scope==='user' && ['cursor','github-copilot'].includes(agent)) throw new Error('Use project scope for this assistant')
  const root=realpathSync(resolve(scope==='user'?home:projectRoot))
  if (!lstatSync(root).isDirectory()) throw new Error('Installation root must be a directory')
  const segments=[agents.get(agent),'skills']
  const parent=join(root,...segments)
  return {root,segments,parent,target:join(parent,'clarify-by-example')}
}
export function safeDirectory(root,segments,{create=false}={}) {
  let current=root
  for(const segment of segments) {
    current=join(current,segment)
    try {
      const entry=lstatSync(current)
      if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error('Installation directory is not a regular directory')
    } catch(error) {
      if(error.code!=='ENOENT') throw error
      if(!create) return null
      mkdirSync(current)
    }
  }
  return current
}
