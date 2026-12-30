import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../', import.meta.url))
mkdirSync(new URL('../dist/', import.meta.url), {recursive:true})
// Archiving a subtree skips the repository's root .gitattributes on Windows.
execFileSync('git', ['-c','core.autocrlf=false','archive','--format=zip','--prefix=clarify-by-example/',
  '--output=dist/clarify-by-example.zip','HEAD:skills/clarify-by-example'], {cwd})
console.log('Created dist/clarify-by-example.zip from the committed skill at HEAD.')
execFileSync('git', ['archive','--format=zip','--output=dist/clarify-demo.zip','HEAD:docs','index.html'], {cwd})
console.log('Created dist/clarify-demo.zip from the committed playground at HEAD.')

// The toolkit is a separate, explicitly full source snapshot; the skill bundle
// stays lightweight and the browser bundle stays standalone.
execFileSync('git', ['archive','--format=zip','--prefix=clarify-toolkit/',
  '--output=dist/clarify-toolkit.zip','HEAD'], {cwd})
console.log('Created dist/clarify-toolkit.zip from the committed toolkit at HEAD.')
