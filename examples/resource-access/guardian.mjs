import {readContract} from '../../packages/core/contract.mjs'
import {buildCatalog} from '../../packages/core/catalog.mjs'
import {reviewContracts} from '../../packages/core/guardian.mjs'
import {downloadableIds,publishedOnlyIds} from './download.mjs'

const contract=readContract(new URL('./contract.json',import.meta.url))
export async function compareDemo() {
  const catalog=buildCatalog([contract])
  const run=action=>reviewContracts({base:catalog,proposed:catalog,adapters:new Map([[contract.id,action]])})
  const original=await run(publishedOnlyIds)
  const fixed=await run(downloadableIds)
  return {original,fixed}
}
