import { resolve } from 'node:path'
import { check, tasks } from './suite.mjs'

const [id, folder] = process.argv.slice(2)
const results = check(tasks.get(id), resolve(folder))
console.log(JSON.stringify(results))
