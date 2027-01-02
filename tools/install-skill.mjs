import { fileURLToPath } from 'node:url'
import { planTarget } from './install/target.mjs'
import { sourceInfo } from './install/inventory.mjs'
import { installationStatus } from './install/status.mjs'
import { installSkill } from './install/install.mjs'
import { updateSkill } from './install/update.mjs'
import { doctorSkill } from './install/doctor.mjs'

const help='Usage: node tools/install-skill.mjs <status|install|update> --agent <codex|claude-code|cursor|github-copilot> --scope <project|user> [--project-root PATH] [--dry-run]\n' +
  '       node tools/install-skill.mjs doctor --agent <codex|claude-code|cursor|github-copilot> [--project-root PATH]'
function parse(args) {
  const [action,...flags]=args
  if(!['status','install','update','doctor'].includes(action)) throw new Error(help)
  const options={}
  const names=new Map([['--agent','agent'],['--scope','scope'],['--project-root','projectRoot']])
  for(let i=0;i<flags.length;i++) {
    const flag=flags[i]
    if(flag==='--dry-run' && options.dryRun===undefined) { options.dryRun=true;continue }
    const name=names.get(flag)
    if(!name || options[name]!==undefined || !flags[i+1] || flags[i+1].startsWith('--')) throw new Error(help)
    options[name]=flags[++i]
  }
  if(!options.agent) throw new Error(help)
  if(action==='doctor') {
    if(options.scope || options.dryRun) throw new Error(help)
  } else if(!options.scope || (options.scope==='user' && options.projectRoot)) throw new Error(help)
  return {action,options}
}
try {
  if(process.argv.length===3 && ['-h','--help'].includes(process.argv[2])) console.log(help)
  else {
    const {action,options}=parse(process.argv.slice(2))
    const sourceDir=fileURLToPath(new URL('../skills/clarify-by-example',import.meta.url))
    if(action==='doctor') console.log(JSON.stringify(doctorSkill(options,sourceDir),null,2))
    else {
      const plan=planTarget(options)
      const result=action==='status'
        ? {...installationStatus(plan,sourceInfo(sourceDir)),target:plan.target,sourceVersion:sourceInfo(sourceDir).version}
        : action==='install'?installSkill(plan,sourceDir,options):updateSkill(plan,sourceDir,options)
      console.log(JSON.stringify(result,null,2))
    }
  }
} catch(error) {
  console.error(error.message)
  process.exitCode=1
}
