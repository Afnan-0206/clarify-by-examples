import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { safeDirectory } from './target.mjs'
import { receiptName, sourceInfo } from './inventory.mjs'

export function installationStatus(plan,source) {
  if(!safeDirectory(plan.root,plan.segments)) return {state:'missing'}
  let entry
  try { entry=lstatSync(plan.target) } catch(error) {
    if(error.code==='ENOENT') return {state:'missing'}
    throw error
  }
  if(!entry.isDirectory() || entry.isSymbolicLink()) return {state:'unsafe'}
  let installed
  try { installed=sourceInfo(plan.target) } catch { return {state:'modified'} }
  let receipt
  try {
    const path=join(plan.target,receiptName)
    if(!lstatSync(path).isFile()) return {state:'modified',version:installed.version}
    receipt=JSON.parse(readFileSync(path,'utf8'))
  } catch(error) {
    return {state:error.code==='ENOENT'?'unmanaged':'modified',version:installed.version}
  }
  if(!receipt || typeof receipt!=='object' || receipt.format!==1 || receipt.version!==installed.version || receipt.digest!==installed.digest) {
    return {state:'modified',version:installed.version}
  }
  return {state:installed.digest===source.digest?'current':'different',version:installed.version}
}
