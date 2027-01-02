import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DuplicateJsonKeyError, parseDecisionJson, validateDecision } from './decision.mjs'

function malformedJsonReason(text, error) {
  // Never echo the parser message: it may quote part of the submitted JSON.
  const match = / at position (\d+)(?: \(line \d+ column \d+\))?$/.exec(error.message)
  if (!match) return 'malformed JSON'
  const offset = Number(match[1])
  if (!Number.isSafeInteger(offset) || offset > text.length) return 'malformed JSON'
  const lines = text.slice(0, offset).split(/\r\n|\r|\n/)
  return 'malformed JSON at line ' + lines.length + ', column ' + (lines.at(-1).length + 1)
}

function validate(args) {
  if (args.length !== 1 || !args[0]) {
    console.error('Usage: node validate-decisions.mjs <directory>')
    return 2
  }
  const [dir] = args
  let names
  try {
    names = readdirSync(dir, {withFileTypes:true})
      .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
      .map(entry => entry.name)
      .sort()
  } catch {
    console.error('Cannot read decision directory')
    return 2
  }
  if (!names.length) {
    console.error('No regular .json files found')
    return 1
  }

  const seen = new Map()
  let failures = 0
  for (const name of names) {
    const file = JSON.stringify(name)
    let text
    try {
      text = readFileSync(join(dir,name),'utf8')
      const {id} = validateDecision(parseDecisionJson(text))
      if (seen.has(id)) {
        console.error(file + ': duplicate decision ID (first in ' + seen.get(id) + ')')
        failures++
      } else {
        seen.set(id,file)
      }
    } catch (error) {
      const reason = error instanceof SyntaxError ? malformedJsonReason(text,error)
        : error instanceof DuplicateJsonKeyError ? error.message
        : error.code ? 'unreadable file' : 'invalid decision'
      console.error(file + ': ' + reason)
      failures++
    }
  }
  if (failures) return 1
  console.log('Validated ' + names.length + ' decision files')
  return 0
}

process.exitCode = validate(process.argv.slice(2))
