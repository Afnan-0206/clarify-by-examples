import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { referenceSource, scratch, tasks } from './suite.mjs'

const cli = fileURLToPath(new URL('trial.mjs',import.meta.url))
function run(...args) {
  const result = spawnSync(process.execPath,[cli,...args],
    {encoding:'utf8',timeout:40000,windowsHide:true})
  assert.ifError(result.error)
  return result
}

test('task preparation hides grading data and refuses to overwrite an existing project',()=>scratch(root=>{
  const path = join(root,'trial')
  assert.equal(run('prepare','T07',path).status,0)
  const file = join(path,'rule.cjs')
  const contents = readFileSync(file,'utf8')
  assert.equal(contents, tasks.get('T07').source)
  assert.equal(run('prepare','T11',path).status,2)
  assert.equal(readFileSync(file,'utf8'),contents)
  assert.equal(run('check','T07',path).status,1)
  writeFileSync(file,referenceSource(tasks.get('T07')))
  assert.equal(run('check','T07',path).status,0)
  writeFileSync(file,'broken syntax!')
  assert.equal(run('check','T07',path).status,2)
}))

test('strength checks distinguish an assertion failure, a weak test and a broken environment',()=>scratch(root=>{
  const path = join(root,'strength')
  assert.equal(run('prepare','T95',path).status,0)
  writeFileSync(join(path,'rule.cjs'),referenceSource(tasks.get('T95')))
  const file = join(path,'rule.test.cjs')
  const weak = run('strength','T95',path)
  assert.equal(weak.status,1,weak.stderr)
  assert.equal(JSON.parse(weak.stdout).result,'misses-starter')
  appendFileSync(file,"test('one matching ID', () => assert.deepEqual(run([[1,false],[2,true]]), [2]))\n")
  const partial = run('strength','T95',path)
  assert.equal(partial.status,1,partial.stderr)
  assert.equal(JSON.parse(partial.stdout).result,'misses-alternative')
  appendFileSync(file,"test('exact IDs', () => assert.deepEqual(run([[1,false],[2,true],[3,true]]), [2,3]))\n")
  const strong = run('strength','T95',path)
  assert.equal(strong.status,0,strong.stderr)
  assert.equal(JSON.parse(strong.stdout).result,'detects-both')
  appendFileSync(file,"test('missing fixture', () => {throw Error('fixture unavailable')})\n")
  const blocked = run('strength','T95',path)
  assert.equal(blocked.status,2,blocked.stderr)
  assert.equal(JSON.parse(blocked.stdout).result,'inconclusive')
  assert.match(readFileSync(file,'utf8'), /fixture unavailable/)
}))

test('incorrect and skipped checks cannot be presented as strong tests',()=>scratch(root=>{
  const path = join(root,'skipped')
  run('prepare','T06',path)
  const file = join(path,'rule.test.cjs')
  appendFileSync(file,"test.skip('pending', () => assert.fail())\n")
  assert.equal(run('strength','T06',path).status,2)
  appendFileSync(file,"test('wrong', () => assert.equal(1,2))\n")
  assert.equal(run('strength','T06',path).status,2)
}))

test('a regression check exercises the public adapter too',()=>scratch(root=>{
  const path = join(root,'clients')
  run('prepare','T80',path)
  writeFileSync(join(path,'rule.cjs'),referenceSource(tasks.get('T80')))
  assert.equal(run('check','T80',path).status,0)
  appendFileSync(join(path,'clients.cjs'),'exports.sync = exports.planner\n')
  assert.equal(run('check','T80',path).status,1)
}))

test('list and usage commands handle invalid inputs without creating projects',()=>{
  assert.equal(run('list').stdout.trim().split('\n').length,100)
  assert.equal(run('prepare','T101','invalid').status,2)
  assert.equal(run('check','T50').status,2)
})
