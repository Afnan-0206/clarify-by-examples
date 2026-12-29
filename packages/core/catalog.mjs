import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isScopePath, readContract, validateContract } from './contract.mjs'

export const contractKey = ({id,revision}) => id + '@' + revision

// Build append-only histories; an active contract is the highest consecutive revision.
export function buildCatalog(records) {
  const histories = new Map()
  for (const record of records) {
    validateContract(record)
    if (!histories.has(record.id)) histories.set(record.id,[])
    histories.get(record.id).push(record)
  }
  for (const [id,history] of histories) {
    history.sort((a,b)=>a.revision-b.revision)
    for (const [index,record] of history.entries()) {
      if (record.revision !== index+1) throw new Error('Duplicate or missing revision: ' + id)
    }
  }
  return new Map([...histories].sort(([a],[b])=>a<b?-1:a>b?1:0))
}

export function loadCatalog(directory) {
  const entries = readdirSync(directory,{withFileTypes:true})
    .filter(entry=>entry.isFile() && entry.name.endsWith('.json'))
    .sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
  const records = entries.map(({name})=>{
    try { return readContract(join(directory,name)) }
    catch { throw new Error('Invalid contract file: ' + JSON.stringify(name)) }
  })
  return buildCatalog(records)
}

export const activeContracts = catalog => [...catalog.values()].map(history=>history.at(-1))
export const historyFor = (catalog,id) => [...(catalog.get(id) || [])]
export const allContracts = catalog => [...catalog.values()].flat()

// Scope is a path or directory prefix, never a glob or filesystem instruction.
export function affectedContracts(catalog, changedPaths) {
  if (!Array.isArray(changedPaths) || !changedPaths.every(isScopePath)) throw new Error('Invalid changed paths')
  return activeContracts(catalog).filter(contract=>contract.scope.some(scope=>
    changedPaths.some(path=>path===scope || path.startsWith(scope+'/'))))
}
