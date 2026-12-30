import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { releaseManifest } from './release-manifest.mjs'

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

const revision=execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim()
const manifest=JSON.parse(execFileSync('git',['show','HEAD:package.json'],{cwd,encoding:'utf8'}))
const info=releaseManifest(fileURLToPath(new URL('../dist/',import.meta.url)),revision,manifest.version)
writeFileSync(new URL('../dist/release-manifest.json',import.meta.url),JSON.stringify(info,null,2)+'\n')
console.log('Created dist/release-manifest.json with source revision and SHA-256 checksums.')
