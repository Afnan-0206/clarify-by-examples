import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

function fields(value, keys, location) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !isDeepStrictEqual(Object.keys(value).sort(), keys.split(' ').sort())) {
    throw new Error(location + ' requires exactly: ' + keys)
  }
}

export function parseDecisionJson(text) {
  return JSON.parse(text, (_, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new Error('Use strings for large identifiers and exact decimals')
    }
    // Match JSON serialization in the offline playground.
    return value === 0 ? 0 : value
  })
}

export function validateDecision(decision) {
  fields(decision, 'id rule cases', 'Decision')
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
