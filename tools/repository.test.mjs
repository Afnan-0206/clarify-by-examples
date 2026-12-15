import test from 'node:test'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(file, 'utf8')
const skill = join(root,'skills','clarify-by-example')
const manifest = JSON.parse(read(join(root,'package.json')))

test('skill identity and release version agree with discovery metadata', () => {
  const source = read(join(skill,'SKILL.md')).replaceAll('\r\n','\n')
  const header = source.match(/^---\n([\s\S]+?)\n---\n/)?.[1]
  assert(header)
  assert(header.includes('name: '+manifest.name+'\n'))
  assert(header.includes('version: "'+manifest.version+'"'))
  assert.match(header,/^description: .{30,1024}$/m)
  assert(read(join(skill,'agents','openai.yaml')).includes('$'+manifest.name))
})

function docs(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
    const path=join(dir,entry.name)
    if (entry.isDirectory()) return docs(path)
    return entry.name.endsWith('.md') ? [path] : []
  })
}

test('relative links resolve and installed skill links stay inside the package', () => {
  const files = [...docs(skill), ...docs(join(root,'evaluations')), ...docs(join(root,'docs')),
    ...readdirSync(root).filter(f=>f.endsWith('.md')).map(f=>join(root,f))]
  for (const file of files) {
    for (const [,url] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|#)/.test(url)) continue
      const path=resolve(dirname(file),decodeURIComponent(url.split('#')[0]))
      const base=file.startsWith(skill+sep) ? skill : root
      assert(!relative(base,path).startsWith('..') && existsSync(path),file+' -> '+url)
    }
  }
})

test('offline demo runs from any working directory and exposes the buggy result', () => {
  const output=execFileSync(process.execPath,[join(root,'tools','demo.mjs')],{cwd:skill,encoding:'utf8'})
  assert.equal(output.match(/FAIL/g)?.length,1)
  assert.equal(output.match(/PASS/g)?.length,5)
})

test('each browser demo choice selects exactly one implementation', () => {
  const html = read(join(root,'docs','index.html'))
  assert.doesNotMatch(html, /<(script|link|img|iframe)\b[^>]*\s(src|href)=/i)
  const source = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  const tickets = runInNewContext(source + '\ntickets')
  const expected = [
    ['32 rows','10 rows'],
    ['keeps B','keeps A'],
    ['$0.00 off','$9.50 off']
  ]
  assert.equal(tickets.length,expected.length)
  for (const [i,t] of tickets.entries()) {
    assert.equal(t.options.length,2)
    for (const [j,run] of t.run.entries()) {
      const result = run(t.data)
      assert.equal(t.show(result),expected[i][j])
      assert.deepEqual(result,t.expected[j])
      assert.notDeepEqual(result,t.expected[1-j])
      assert(t.checks[j] && t.guard)
    }
    assert.equal(t.run.length,2)
  }
})
