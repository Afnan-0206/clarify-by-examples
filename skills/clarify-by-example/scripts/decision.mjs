import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

function fields(value, keys, location) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !isDeepStrictEqual(Object.keys(value).sort(), keys.split(' ').sort())) {
    throw new Error(location + ' requires exactly: ' + keys)
  }
}

// Keep in sync with the standalone playground in docs/index.html.
// The text has already passed JSON.parse, so tokens can identify object keys
// without implementing a second JSON grammar.
export class DuplicateJsonKeyError extends Error {
  constructor(text, offset) {
    const lines = text.slice(0, offset).split(/\r\n|\r|\n/)
    super('duplicate JSON key at line ' + lines.length + ', column ' + (lines.at(-1).length + 1))
  }
}

function rejectDuplicateKeys(text) {
  const stack = []
  const tokens = /"(?:\\[\s\S]|[^"\\])*"|[{}\[\]]/g
  const colon = /\s*:/y
  for (const match of text.matchAll(tokens)) {
    const token = match[0]
    if (token === '{') stack.push(new Set())
    else if (token === '[') stack.push(null)
    else if (token === '}' || token === ']') stack.pop()
    else {
      const keys = stack.at(-1)
      colon.lastIndex = match.index + token.length
      if (keys && colon.test(text)) {
        const key = JSON.parse(token)
        if (keys.has(key)) throw new DuplicateJsonKeyError(text, match.index)
        keys.add(key)
      }
    }
  }
}

export function parseDecisionJson(text) {
  const record = JSON.parse(text, (_, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new Error('Use strings for large identifiers and exact decimals')
    }
    // Match JSON serialization in the offline playground.
    return value === 0 ? 0 : value
  })
  rejectDuplicateKeys(text)
  return record
}

export function validateDecision(decision) {
  fields(decision, 'id rule cases', 'Decision')
  // Direct callers must obey the same constraints as readDecision's file loader.
  // Compare the round trip rather than silently accepting JSON.stringify's lossy conversions.
  try {
    if (!isDeepStrictEqual(decision, parseDecisionJson(JSON.stringify(decision)))) throw new Error()
  } catch {
    throw new Error('Decision must contain safe JSON values')
  }
  if (typeof decision.id !== 'string' || !/^[a-z][a-z0-9._-]{0,95}$/.test(decision.id) ||
      typeof decision.rule !== 'string' ||
      !decision.rule.trim()) throw new Error('Provide a stable id and a confirmed rule')
  if (!Array.isArray(decision.cases) || decision.cases.length < 2) {
    throw new Error('Include a distinguishing example and a nearby control')
  }
  const seen = []
  for (const item of decision.cases) {
    fields(item, 'name input expected', 'Example')
    if (typeof item.name !== 'string' || !item.name.trim() || /[\r\n]/.test(item.name) ||
        seen.some(other => other.name.trim() === item.name.trim())) {
      throw new Error('Give each example a unique single-line name')
    }
    const prior = seen.find(other => isDeepStrictEqual(other.input, item.input))
    if (prior) throw new Error(isDeepStrictEqual(prior.expected, item.expected)
      ? 'Duplicate input' : 'Conflicting expectations for the same input')
    seen.push(item)
  }
  return decision
}

export function readDecision(path) {
  return validateDecision(parseDecisionJson(readFileSync(path, 'utf8')))
}
