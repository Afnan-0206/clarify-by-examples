import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const artifactNames=['clarify-by-example.zip','clarify-demo.zip','clarify-toolkit.zip']
export function releaseManifest(directory,revision,version) {
  if(!/^[a-f0-9]{40}$/.test(revision) || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid release identity')
  return {version,revision,artifacts:artifactNames.map(name=>{
    const bytes=readFileSync(join(directory,name))
    if(!bytes.length) throw new Error('Release artifact is empty')
    return {name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
  })}
}
