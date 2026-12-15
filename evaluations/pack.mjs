// Prepare a compact public representation for a batched pilot without the answer key.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { prepare, prompt, scratch, tasks } from './suite.mjs'

export function pack(number) {
  if (![1,2,3,4].includes(number)) throw Error('Expected a pack number from 1 to 4')
  return [...tasks.values()]
    .filter((_,i) => i%4 === number-1)
    .sort((a,b) => Number(a.id.slice(1))-Number(b.id.slice(1)))
}

export function packet(number) {
  return scratch(tmp=>pack(number).map(task=>{
    const dir = join(tmp,task.id)
    prepare(task,dir)
    const read = name=>readFileSync(join(dir,name),'utf8').trim()
    return {
      id:task.id,
      ticket:prompt(task),
      readme:task.docs,
      ...(task.policy && {policy:read('policy.md')}),
      ...(task.clients && {clients:read('clients.cjs')}),
      code:read('rule.cjs'),
      control:task.control,
      ...(task.weak && {additionalTest:task.weak})
    }
  }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [number,dir] = process.argv.slice(2)
  if (!dir) throw Error('Usage: node evaluations/pack.mjs 1 NEW_DIR')
  const rows=packet(Number(number))
  mkdirSync(resolve(dir))
  writeFileSync(join(dir,'requests.jsonl'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'})
}
