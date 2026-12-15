import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../', import.meta.url))
mkdirSync(new URL('../dist/', import.meta.url), {recursive:true})
execFileSync('git', ['archive','--format=zip','--prefix=clarify-by-example/',
  '--output=dist/clarify-by-example.zip','HEAD:skills/clarify-by-example'], {cwd})
console.log('Created dist/clarify-by-example.zip from the committed skill at HEAD.')
