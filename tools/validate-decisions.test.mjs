import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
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

test('locate malformed JSON without echoing its contents', t => {
  const {dir,run} = fixture(t)
  for (const [name,newline] of [['lf','\n'],['crlf','\r\n'],['cr','\r']]) {
    writeFileSync(join(dir,name+'.json'),['{','  "note": "PRIVATE_POSITION_MARKER",','  }'].join(newline))
  }
  writeFileSync(join(dir,'empty.json'),'')
  const result = run(dir)
  assert.equal(result.status,1)
  assert.equal(result.stdout,'')
  assert.doesNotMatch(result.stderr,/PRIVATE_POSITION_MARKER/)
  assert.deepEqual(result.stderr.trimEnd().split('\n'),[
    '"cr.json": malformed JSON at line 3, column 3',
    '"crlf.json": malformed JSON at line 3, column 3',
    '"empty.json": malformed JSON',
    '"lf.json": malformed JSON at line 3, column 3'
  ])
})

test('locate duplicate keys without echoing their names or values', t => {
  const {dir,run} = fixture(t)
  for (const [name,newline] of [['lf','\n'],['crlf','\r\n'],['cr','\r']]) {
    writeFileSync(join(dir,name+'.json'),[
      '{"id":"demo-'+name+'","rule":"one","cases":[{"name":"first","input":{',
      '  "PRIVATE_KEY": "PRIVATE_VALUE",',
      '  "PRIVATE_KEY": 2',
      '},"expected":true},{"name":"second","input":2,"expected":false}]}'
    ].join(newline))
  }
  const result = run(dir)
  assert.equal(result.status,1)
  assert.equal(result.stdout,'')
  assert.deepEqual(result.stderr.trimEnd().split('\n'),[
    '"cr.json": duplicate JSON key at line 3, column 3',
    '"crlf.json": duplicate JSON key at line 3, column 3',
    '"lf.json": duplicate JSON key at line 3, column 3'
  ])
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

test('reject duplicate IDs despite different JSON filenames', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'first.json'),example)
  writeFileSync(join(dir,'second.json'),example)
  const result = run(dir)
  assert.equal(result.status,1)
  assert.match(result.stderr,/duplicate decision ID/)
  assert.doesNotMatch(result.stderr,/orders\.export\.v1/)
})

test('reject invalid numeric identifiers and inconsistent expectations', t => {
  const {dir,run} = fixture(t)
  const original = JSON.parse(example)
  const invalidCases = [
    {...original,id:123},
    {...original,cases:[original.cases[0],original.cases[0]]},
    {...original,cases:[original.cases[0], {...original.cases[0],name:'different',expected:'different'}]}
  ]
  for (const [index,record] of invalidCases.entries()) {
    writeFileSync(join(dir,index+'.json'),JSON.stringify(record))
  }
  const result = run(dir)
  assert.equal(result.status,1)
  assert.match(result.stderr,/invalid decision/)
  assert.doesNotMatch(result.stderr,/different/)
})

test('validate filenames containing spaces without losing error context', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'my decision.json'),example)
  const result = run(dir)
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/Validated 1 decision files/)
})

function runNpm(...args) {
  // npm supplies its JS entry point when running npm test. Invoking it with
  // Node avoids trying to spawn the Windows npm.cmd shim without a shell.
  const npmCli = process.env.npm_execpath ||
    (process.platform === 'win32' ? join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js') : null)
  const result = spawnSync(npmCli ? process.execPath : 'npm',
    [...(npmCli ? [npmCli] : []),'run','--silent','decisions','--',...args],{
      cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8',timeout:30000
    })
  assert.ifError(result.error)
  return result
}

test('npm run decisions handles a directory path containing spaces', t => {
  const {dir,run} = fixture(t)
  writeFileSync(join(dir,'a.json'),example)
  const direct = run(dir)
  const viaNpm = runNpm(dir)
  assert.equal(direct.status,0,direct.stderr)
  assert.equal(viaNpm.status,direct.status,viaNpm.stderr)
  assert.equal(viaNpm.stdout,direct.stdout)
  assert.match(viaNpm.stdout,/Validated 1 decision files/)

  const plainDir = join(dirname(dir),'decisions')
  mkdirSync(plainDir)
  writeFileSync(join(plainDir,'a.json'),example)
  const plain = runNpm(plainDir)
  assert.equal(plain.status,0,plain.stderr)
  assert.equal(plain.stdout,direct.stdout)

  writeFileSync(join(dir,'bad.json'),'{')
  const invalid = run(dir)
  const invalidNpm = runNpm(dir)
  assert.equal(invalid.status,1)
  assert.equal(invalidNpm.status,invalid.status)
  assert.equal(invalidNpm.stdout,invalid.stdout)
  assert.equal(invalidNpm.stderr,invalid.stderr)
  const missing = run(join(dir,'missing'))
  const missingNpm = runNpm(join(dir,'missing'))
  assert.equal(missing.status,2)
  assert.equal(missingNpm.status,missing.status)
})
