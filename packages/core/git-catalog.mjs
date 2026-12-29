import { execFileSync } from 'node:child_process'
import { buildCatalog } from './catalog.mjs'
import { isScopePath, parseContract } from './contract.mjs'

const shaPattern=/^[0-9a-f]{40}$/
const git = (cwd,args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:5*1024*1024,stdio:['ignore','pipe','pipe']})

// Read base data directly from Git objects; never checkout or execute base-supplied code.
export function loadGitCatalog(cwd, sha, directory) {
  if (!shaPattern.test(sha) || !isScopePath(directory)) throw new Error('Invalid base SHA or contract directory')
  try {
    if (git(cwd,['cat-file','-t',sha]).trim()!=='commit') throw new Error('Not a commit')
    const entry=git(cwd,['--literal-pathspecs','ls-tree','-z',sha,'--',directory])
    if (!entry) return buildCatalog([])
    if (!entry.startsWith('040000 tree ')) throw new Error('Not a directory')
    const files=git(cwd,['ls-tree','-z',sha+':'+directory]).split('\0').filter(Boolean)
    const records=[]
    for (const file of files) {
      const match=/^(100644|100755) blob ([0-9a-f]{40})\t([\s\S]+)$/.exec(file)
      if (!match || !match[3].endsWith('.json')) continue
      records.push(parseContract(git(cwd,['cat-file','blob',match[2]])))
    }
    return buildCatalog(records)
  } catch {
    throw new Error('Cannot read base contract catalog')
  }
}
