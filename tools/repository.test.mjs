import test from 'node:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { readDecision } from '../skills/clarify-by-example/scripts/decision.mjs'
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

// The named links in README.md are the source of truth for package metadata.
const normalizeUrl = value => typeof value === 'string' ? value.replace(/\/+$/, '') : null

function metadataLinkErrors(readme, metadata) {
  const errors = []
  const repo = metadata.repository
  const repoUrl = typeof repo === 'string' && repo.startsWith('github:')
    ? 'https://github.com/' + repo.slice('github:'.length)
    : null
  const canonicalRepo = readme.match(/\[GitHub repository\]\((https:\/\/[^)\s]+)\)/)?.[1]
  const canonicalDocs = readme.match(/\[Try the live playground\]\((https:\/\/[^)\s]+)\)/)?.[1]
  if (!canonicalRepo) errors.push('README has no canonical repository URL')
  else if (normalizeUrl(repoUrl) !== normalizeUrl(canonicalRepo)) {
    errors.push('package repository does not match the README repository URL')
  }
  if (!canonicalDocs) errors.push('README has no canonical documentation URL')
  else if (normalizeUrl(metadata.homepage) !== normalizeUrl(canonicalDocs)) {
    errors.push('package homepage does not match the README documentation URL')
  }
  return errors
}

test('package metadata links match the canonical README links', () => {
  const readme = read(join(root,'README.md'))
  assert.deepEqual(metadataLinkErrors(readme, manifest), [])
})

test('metadata link check catches changed or misspelled package URLs', () => {
  const readme = read(join(root,'README.md'))
  const wrongRepo = {...manifest, repository: 'github:Afnan-0206/clarify-by-example'}
  assert.ok(metadataLinkErrors(readme, wrongRepo).some(error => error.includes('repository')))
  const wrongHomepage = {...manifest, homepage: manifest.homepage.replace('clarify-by-examples', 'clarify-by-example')}
  assert.ok(metadataLinkErrors(readme, wrongHomepage).some(error => error.includes('homepage')))
  assert.ok(metadataLinkErrors(readme, {...manifest, homepage: 42}).some(error => error.includes('homepage')))
})

test('unrelated README URLs are not rejected or mistaken for canonical links', () => {
  const readme = read(join(root,'README.md')) + '\n[unrelated](https://example.com/guide)\n'
  assert.deepEqual(metadataLinkErrors(readme, manifest), [])
  const missing = readme.replace('[GitHub repository]', '[another link]')
  assert.ok(metadataLinkErrors(missing, manifest).some(error => error.includes('canonical repository')))
})

test('browser and Node agree on saved decisions', t => {
  const dir = mkdtempSync(join(tmpdir(),'parity-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file = join(dir,'decision.json')
  const source = read(join(root,'docs','index.html')).match(/<script>([\s\S]*?)<\/script>/)[1]
  const browser = runInNewContext(source + '\ntext => validateDecision(parseCases(text))')
  const first = {name:'first',input:{a:1,b:false},expected:null}
  const second = {name:'second',input:0,expected:false}
  const sample = {id:'test',rule:'Preserve order',cases:[first,second]}
  const pair = change => ({cases:[first,{...second,...change}]})
  for (const [label,change,valid] of [
    ['falsy values',{},true],
    ['empty string',pair({expected:''}),true],
    ['longest ID',{id:'a'.repeat(96)},true],
    ['non-string ID',{id:{toString:0}},false],
    ['negative zero output',pair({expected:'ZERO'}),true],
    ['signed zero collision',{cases:[{...first,input:'ZERO'},second]},false],
    ['extra field',{extra:1},false],
    ['extra case field',pair({extra:1}),false],
    ['missing expected',pair({expected:undefined}),false],
    ['key order',pair({input:{b:false,a:1}}),false],
    ['duplicate input',pair({input:first.input,expected:null}),false],
    ['unsafe integer',pair({input:[2**53]}),false],
    ['long ID',{id:'a'.repeat(97)},false],
    ['blank rule',{rule:' '},false],
    ['duplicate name',pair({name:' first '}),false],
    ['multiline name',pair({name:'two\nlines'}),false]
  ]) {
    const text = JSON.stringify({...sample,...change}).replace('"ZERO"','-0')
    writeFileSync(file,text)
    if (valid) {
      const record = browser(text)
      assert.deepEqual(readDecision(file),JSON.parse(JSON.stringify(record)),label)
      assert.equal(Object.is(record.cases[1].expected,-0),false,label)
    } else {
      assert.throws(()=>browser(text),undefined,label)
      assert.throws(()=>readDecision(file),undefined,label)
    }
  }
})

test('browser and Node reject the same duplicate keys in raw JSON', t => {
  const dir = mkdtempSync(join(tmpdir(),'duplicate-parity-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file = join(dir,'decision.json')
  const source = read(join(root,'docs','index.html')).match(/<script>([\s\S]*?)<\/script>/)[1]
  const browser = runInNewContext(source + '\ntext => validateDecision(parseCases(text))')
  const text = '{"id":"test","rule":"test","cases":[{"name":"one","input":1,"expected":true},{"name":"two","input":2,"expected":false}]}'
  for (const input of [
    '{"x":0,"x":1}',
    '[{"x":0,"x":1}]',
    String.raw`{"private-key":0,"\u0070rivate-key":1}`,
    String.raw`{"a\"b":0,"a\"b":1}`
  ]) {
    const record = text.replace('"input":1','"input":'+input)
    writeFileSync(file,record)
    let message
    assert.throws(()=>readDecision(file),error=>{
      message = error.message
      return /^duplicate JSON key at line \d+, column \d+$/.test(message)
    })
    assert.throws(()=>browser(record),error=>error.message===message)
  }
  const valid = text.replace('"input":1',String.raw`"input":[{"\u0078":0},{"x":{"x":1}},"a\"b:{}",{"__proto__":false}]`)
  writeFileSync(file,valid)
  assert.deepEqual(readDecision(file),JSON.parse(JSON.stringify(browser(valid))))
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
      if (/^https?:/.test(url)) continue
      const [target, fragment] = url.split('#')
      const path=target ? resolve(dirname(file),decodeURIComponent(target)) : file
      const base=file.startsWith(skill+sep) ? skill : root
      assert(!relative(base,path).startsWith('..') && existsSync(path),file+' -> '+url)
      if (fragment && path.endsWith('.md')) {
        // The guides link to simple, unique ATX headings.
        const headings = [...read(path).matchAll(/^#{1,6} +(.+)$/gm)]
          .map(([,title]) => title.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replaceAll(' ','-'))
        assert(headings.includes(decodeURIComponent(fragment)),file+' -> '+url)
      }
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
    ['$0.00 off','$9.50 off'],
    ['includes A','includes A, B']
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

test('offline CSV demo deduplicates shared export IDs before paginating', () => {
  const fixture = JSON.parse(read(join(skill,'examples','export.json')))
  const duplicate = fixture.cases.find(c=>c.name==='Duplicate matching rows appear once in source order')
  assert.ok(duplicate, 'The shared duplicate-ID case must exist')
  const {rows,excluded,page,size} = duplicate.input
  const data = {ids:Object.freeze([...rows]),excluded:Object.freeze([...excluded]),page,size}
  const snapshot = JSON.stringify(data)
  const source = read(join(root,'docs','index.html')).match(/<script>([\s\S]*?)<\/script>/)[1]
  const ticket = runInNewContext(source+'\n;tickets.find(t=>t.id===\'orders.export\')')
  assert.deepEqual([...ticket.run[0](data)],duplicate.expected)
  assert.deepEqual([...ticket.run[1](data)],duplicate.expected.slice((page-1)*size,page*size))
  assert.equal(JSON.stringify(data),snapshot)
})

test('CSV legend identifies the exact active IDs without relying on the grid', () => {
  const html=read(join(root,'docs','index.html'))
  const source=html.match(/<script>([\s\S]*?)<\/script>/)[1]
  const {tickets,csvLegend,describeOrderIds}=runInNewContext(source+'\n;({tickets,csvLegend,describeOrderIds})')
  const ticket=tickets[0]
  const outputs=ticket.run.map(run=>run(ticket.data))
  assert.equal(csvLegend(ticket.data,undefined,outputs[1]),
    'Visible page 2: IDs 11–20. No export rule selected. Excluded by filter: ID 33.')
  assert.equal(csvLegend(ticket.data,0,outputs[0]),
    'Chosen export (all matches): IDs 1–32. Excluded by filter: ID 33.')
  assert.equal(csvLegend(ticket.data,1,outputs[1]),
    'Chosen export (visible page 2 only): IDs 11–20. Excluded by filter: ID 33.')
  assert.equal(describeOrderIds([1,2,4,7,8,9]),'1–2, 4, 7–9')
  assert.equal(describeOrderIds([]),'none')
})

test('every downloaded sample loads in Node and rejects the competing rule', t => {
  const dir=mkdtempSync(join(tmpdir(),'sample-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const html=read(join(root,'docs','index.html'))
  const source=html.match(/<script>([\s\S]*?)<\/script>/)[1]
  const demo=runInNewContext(source+'\n;({tickets,decisionFor,checkChoice})')
  const contacts=demo.tickets.find(t=>t.id==='contacts.winner')
  assert.ok(contacts)
  for (const ticket of demo.tickets) {
    assert.throws(()=>demo.decisionFor(ticket),/Choose a rule/)
    const data=structuredClone(ticket.data)
    for (const choice of [0,1]) {
      const file=join(dir,'case.json')
      const record=demo.decisionFor(ticket,choice)
      writeFileSync(file,JSON.stringify(record))
      const saved=readDecision(file)
      if (ticket===contacts) {
        const a={id:'A',day:2}, b={id:'B',day:1}
        assert.equal(saved.id,'contacts.winner.demo')
        assert.deepEqual(saved.cases,[
          {name:'Distinguishing example',input:[b,a],expected:choice===0?'B':'A'},
          {name:'One unique contact',input:[{id:'C',day:3}],expected:'C'},
          {name:'Original order',input:[a,b],expected:'A'}
        ])
        assert.deepEqual(demo.decisionFor(ticket,choice),record)
      } else {
        assert.equal(saved.cases.length,2)
        const {name,input,expected}=ticket.control
        assert.deepEqual(saved.cases[1],structuredClone({name,input,expected:expected[choice]}))
      }
      assert.deepEqual(structuredClone(ticket.data),data)
      for(const item of saved.cases) {
        const actual=ticket.run[choice](item.input)
        assert.deepStrictEqual(JSON.parse(JSON.stringify(actual)),item.expected)
      }
      assert(demo.checkChoice(ticket,choice,ticket.run[choice]).every(c=>c.pass))
      assert.equal(demo.checkChoice(ticket,choice,ticket.run[1-choice])[0].pass,false)
    }
  }
})
