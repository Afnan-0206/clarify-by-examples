import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeDirectory } from './target.mjs'
import { receiptName, sourceInfo } from './inventory.mjs'

export function stageSkill(plan,sourceDir,source) {
  safeDirectory(plan.root,plan.segments,{create:true})
  const staging=mkdtempSync(join(plan.parent,'.clarify-stage-'))
  try {
    for(const entry of source.files) {
      const output=join(staging,...entry.name.split('/'))
      mkdirSync(dirname(output),{recursive:true})
      copyFileSync(join(sourceDir,...entry.name.split('/')),output)
    }
    if(sourceInfo(staging).digest!==source.digest) throw new Error('Skill copy did not match source')
    writeFileSync(join(staging,receiptName),JSON.stringify({format:1,version:source.version,digest:source.digest},null,2)+'\n',{flag:'wx'})
    return staging
  } catch(error) {
    rmSync(staging,{recursive:true,force:true})
    throw error
  }
}
