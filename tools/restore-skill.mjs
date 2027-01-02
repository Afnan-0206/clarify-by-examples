import { planTarget } from './install/target.mjs'
import { restoreSkill } from './install/restore.mjs'

const help='Usage: node tools/restore-skill.mjs --agent <codex|claude-code|cursor|github-copilot> --scope <project|user> --backup skill-XXXXXX [--project-root PATH] [--dry-run|--apply]\nDefault: preview only. Use --apply to restore the selected backup; retain any existing managed installation.'
function parse(flags) {
  const options={}
  const names=new Map([['--agent','agent'],['--scope','scope'],['--project-root','projectRoot'],['--backup','backup']])
  for(let i=0;i<flags.length;i++) {
    const flag=flags[i]
    if(['--dry-run','--apply'].includes(flag) && options.dryRun===undefined) {
      options.dryRun=flag==='--dry-run'
      continue
    }
    const name=names.get(flag)
    if(!name || options[name]!==undefined || !flags[i+1] || flags[i+1].startsWith('--')) throw new Error(help)
    options[name]=flags[++i]
  }
  if(!options.agent || !options.scope || !options.backup ||
    (options.scope==='user' && options.projectRoot)) throw new Error(help)
  return options
}
try {
  const flags=process.argv.slice(2)
  if(flags.length===1 && ['-h','--help'].includes(flags[0])) console.log(help)
  else {
    const options=parse(flags)
    const result=restoreSkill(planTarget(options),options.backup,{dryRun:options.dryRun??true})
    console.log(JSON.stringify(result,null,2))
  }
} catch(error) {
  console.error(error.message)
  process.exitCode=1
}
