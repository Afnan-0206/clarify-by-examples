import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../skills/clarify-by-example/scripts/validate-decisions.mjs',import.meta.url))
const example = readFileSync(new URL('../skills/clarify-by-example/examples/export.json',import.meta.url),'utf8')

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'validator-'))
  t.after(() => rmSync(cwd,{recursive:true,force:true}))
  const dir = join(cwd,'saved decisions')
  mkdirSync(dir)
  function run(...args) {
    const result = spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',timeout:10000})
    assert.ifError(result.error)
    return result
  }
  return {dir,run}
}

test('validate decisions from another working directory without modifying them', t => {
  const {dir,run} = fixture(t)
  const file = join(dir,'a.json')
  writeFileSync(file,example)
  writeFileSync(join(dir,'b.json'),example.replace('orders.export.v1','orders.export.v2'))
  writeFileSync(join(dir,'notes.txt'),'not JSON')
  mkdirSync(join(dir,'nested.json'))
  writeFileSync(join(dir,'nested.json','bad.json'),'{')
  const result = run('saved decisions')
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/Validated 2/)
  assert.equal(readFileSync(file,'utf8'),example)
})

test('report every error in filename order without disclosing values', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'z.json'),example)
  writeFileSync(join(dir,'b.json'),'{"secret":"PRIVATE_MARKER"}')
  writeFileSync(join(dir,'a.json'),'PRIVATE_MARKER')
  writeFileSync(join(dir,'c.json'),example)
  const result = run(dir)
  assert.equal(result.status,1)
  assert.doesNotMatch(result.stdout+result.stderr,/PRIVATE_MARKER/)
  assert.match(result.stderr,/"a.json": malformed JSON\s+"b.json": invalid decision\s+"z.json": duplicate decision ID .*"c.json"/)
})

test('distinguish empty folders from invalid invocations and missing paths', t => {
  const {dir,run} = fixture(t)
  assert.equal(run(dir).status,1)
  assert.equal(run().status,2)
  assert.equal(run(dir,dir).status,2)
  assert.equal(run(join(dir,'missing')).status,2)
})

test('skip symlinks even when their names end in .json', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'original.json'),example)
  try {
    symlinkSync('original.json',join(dir,'alias.json'))
  } catch (error) {
    if (error.code === 'EPERM') return t.skip('symlink creation unavailable')
    throw error
  }
  assert.equal(run(dir).status,0)
})

test('npm run decisions handles a directory path containing spaces', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'a.json'),example)
  const direct = run('saved decisions')
  const viaNpm = spawnSync('npm',['run','decisions','--',dir],{
    cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8',timeout:30000
  })
  assert.ifError(viaNpm.error)
  assert.equal(direct.status,0,direct.stderr)
  assert.equal(viaNpm.status,0,viaNpm.stderr)
  assert.match(direct.stdout,/Validated 1/)
  assert.match(viaNpm.stdout,/Validated 1/)
})
