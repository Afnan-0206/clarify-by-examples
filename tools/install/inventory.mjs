import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const receiptName='.clarify-install.json'
export function inventory(directory) {
  if(!lstatSync(directory).isDirectory()) throw new Error('Skill directory must be a regular directory')
  const files=[]
  function walk(root,prefix='') {
    for(const entry of readdirSync(root,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)) {
      if(!prefix && entry.name===receiptName) continue
      const name=prefix+entry.name
      const full=join(root,entry.name)
      if(entry.isDirectory()) walk(full,name+'/')
      else if(entry.isFile()) files.push({name,sha256:createHash('sha256').update(readFileSync(full)).digest('hex')})
      else throw new Error('Skill contains a symbolic link or special file')
    }
  }
  walk(directory)
  return files
}
export function sourceInfo(directory) {
  const files=inventory(directory)
  if(!files.some(entry=>entry.name==='SKILL.md')) throw new Error('Missing skill metadata')
  const text=readFileSync(join(directory,'SKILL.md'),'utf8').replaceAll('\r\n','\n')
  const header=text.match(/^---\n([\s\S]+?)\n---\n/)?.[1]
  const version=header?.match(/^\s+version: "([0-9]+\.[0-9]+\.[0-9]+)"$/m)?.[1]
  if(!version || !header.includes('name: clarify-by-example\n')) throw new Error('Invalid skill metadata')
  return {version,digest:createHash('sha256').update(JSON.stringify(files)).digest('hex'),files}
}
