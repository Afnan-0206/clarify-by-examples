import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { artifactNames,releaseManifest } from './release-manifest.mjs'
test('release manifest ties the exact archive bytes to a full revision and version',t=>{
  const dir=mkdtempSync(join(tmpdir(),'clarify release '))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  assert.throws(()=>releaseManifest(dir,'a'.repeat(40),'1.2.3'))
  for(const name of artifactNames) writeFileSync(join(dir,name),name)
  const first=releaseManifest(dir,'a'.repeat(40),'1.2.3')
  assert.equal(first.revision,'a'.repeat(40))
  assert.deepEqual(first.artifacts.map(x=>x.name),artifactNames)
  assert.equal(first.artifacts[0].sha256,createHash('sha256').update(artifactNames[0]).digest('hex'))
  writeFileSync(join(dir,artifactNames[0]),'changed')
  assert.notEqual(releaseManifest(dir,'a'.repeat(40),'1.2.3').artifacts[0].sha256,first.artifacts[0].sha256)
  assert.throws(()=>releaseManifest(dir,'HEAD','1.2.3'))
  writeFileSync(join(dir,artifactNames[1]),'')
  assert.throws(()=>releaseManifest(dir,'a'.repeat(40),'1.2.3'))
})
