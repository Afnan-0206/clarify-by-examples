import { isDeepStrictEqual } from 'node:util'
import { contractKey } from './catalog.mjs'

// The adapter registry is trusted, reviewed code. JSON never supplies an import or command.
// Do not include inputs, expected/actual values or thrown exception text in result reports.
export async function verifyContract(contract, adapters) {
  const key=contractKey(contract)
  const action=adapters.get(contract.id)
  if (typeof action !== 'function') return {key,status:'unverified',cases:[]}
  const cases=[]
  for (const [index,item] of contract.cases.entries()) {
    let status
    try {
      const actual=await action(structuredClone(item.input))
      status=isDeepStrictEqual(actual,item.expected)?'passed':'failed'
    } catch {
      status='error'
    }
    cases.push({number:index+1,status})
  }
  return {key,status:cases.every(item=>item.status==='passed')?'passed':'failed',cases}
}
