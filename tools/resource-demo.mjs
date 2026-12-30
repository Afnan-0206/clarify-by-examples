import {compareDemo} from '../examples/resource-access/guardian.mjs'
const {original,fixed}=await compareDemo()
const [oldEvidence]=original.verification
const [newEvidence]=fixed.verification
console.log('Synthetic student resource download')
console.log('Basic public-only control: '+oldEvidence.cases[3].status)
console.log('Published-only implementation: '+original.status)
console.log('Policy-aware implementation: '+fixed.status)
console.log('Case results (old -> fixed):')
for (const [i,item] of oldEvidence.cases.entries()) {
  console.log('  '+item.number+': '+item.status+' -> '+newEvidence.cases[i].status)
}
if(original.status!=='blocked' || fixed.status!=='passed') process.exitCode=1
