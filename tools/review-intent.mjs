// Example wiring for this repository. Other projects supply their own trusted adapters.
import { loadCatalog } from '../packages/core/catalog.mjs'
import { loadGitCatalog } from '../packages/core/git-catalog.mjs'
import { reviewContracts } from '../packages/core/guardian.mjs'
import { exportIds } from '../skills/clarify-by-example/examples/export.mjs'

const [mode,basePath,proposedPath,...changedPaths]=process.argv.slice(2)
if (!['--directories','--git-base'].includes(mode) || !basePath || !proposedPath) {
  console.error('Usage: node tools/review-intent.mjs --directories <base-dir> <proposed-dir> [changed paths...]')
  console.error('       node tools/review-intent.mjs --git-base <full-base-sha> <proposed-dir> [changed paths...]')
  process.exitCode=2
} else {
  try {
    const base=mode==='--git-base'
      ? loadGitCatalog(process.cwd(),basePath,'examples/contracts')
      : loadCatalog(basePath)
    const proposed=loadCatalog(proposedPath)
    const adapters=new Map([['orders.export',exportIds]])
    const report=await reviewContracts({base,proposed,changedPaths,adapters})
    console.log(JSON.stringify(report,null,2))
    // An explicit review-required exit code is not a pass.
    process.exitCode=report.status==='passed'?0:report.status==='blocked'?1:3
  } catch {
    console.error('Unable to review intent: check catalog paths, records and Git base')
    process.exitCode=2
  }
}
