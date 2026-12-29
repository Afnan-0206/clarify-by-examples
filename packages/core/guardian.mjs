import { isDeepStrictEqual } from 'node:util'
import { activeContracts, affectedContracts, allContracts, contractKey } from './catalog.mjs'
import { verifyContract } from './verify.mjs'

// Compare reviewed base history to the proposed history. Replaying base expectations
// prevents tests modified in the same change from silently blessing a regression.
export async function reviewContracts({base, proposed, changedPaths=[], adapters=new Map()}) {
  const baseByKey=new Map(allContracts(base).map(contract=>[contractKey(contract),contract]))
  const proposedByKey=new Map(allContracts(proposed).map(contract=>[contractKey(contract),contract]))
  const findings=[]
  if (!baseByKey.size && !proposedByKey.size) findings.push({kind:'no-contracts',severity:'review'})
  for (const [key,record] of baseByKey) {
    if (!proposedByKey.has(key)) findings.push({key,kind:'history-removed',severity:'blocking'})
    else if (!isDeepStrictEqual(record,proposedByKey.get(key))) findings.push({key,kind:'history-rewritten',severity:'blocking'})
  }
  for (const [key,record] of proposedByKey) {
    if (!baseByKey.has(key)) findings.push({key,kind:record.revision===1?'new-contract':'new-revision',severity:'review'})
  }
  for (const record of affectedContracts(proposed,changedPaths)) {
    findings.push({key:contractKey(record),kind:'scope-touched',severity:'info'})
  }
  const verification=[]
  // Replay all active base rules, even when omitted from proposed scope metadata,
  // and new active rules not previously checked. Old versions remain in history.
  const replay=new Map(activeContracts(base).map(record=>[contractKey(record),record]))
  for (const record of activeContracts(proposed)) {
    if (!replay.has(contractKey(record))) replay.set(contractKey(record),record)
  }
  for (const [key,record] of replay) {
    const result=await verifyContract(record,adapters)
    verification.push(result)
    if(result.status==='failed') findings.push({key,kind:'behavior-mismatch',severity:'blocking'})
    if(result.status==='unverified') findings.push({key,kind:'adapter-missing',severity:'review'})
  }
  const status=findings.some(item=>item.severity==='blocking')?'blocked':
    findings.some(item=>item.severity==='review')?'review-required':'passed'
  return {status,findings,verification}
}
