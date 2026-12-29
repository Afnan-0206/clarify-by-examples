import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { parseDecisionJson, validateDecision } from '../../skills/clarify-by-example/scripts/decision.mjs'

const keys = ['schemaVersion','id','revision','supersedes','rule','basis','scope','cases'].sort()

// Repository-relative, portable paths: no traversal, globs, drive letters or control characters.
export function isScopePath(path) {
  return typeof path === 'string' && path.length > 0 &&
    !/[\\\\:*?"<>|\u0000-\u001f\u007f]/u.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..')
}

export function validateContract(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !isDeepStrictEqual(Object.keys(value).sort(), keys)) throw new Error('Invalid contract fields')
  // The in-memory API must obey the same JSON constraints as file loading.
  try {
    if (!isDeepStrictEqual(value,parseDecisionJson(JSON.stringify(value)))) throw new Error()
  } catch { throw new Error('Contract must contain safe JSON values') }
  const {schemaVersion, id, revision, supersedes, rule, basis, scope, cases} = value
  if (schemaVersion !== 1) throw new Error('Unsupported contract schema version')
  if (!Number.isSafeInteger(revision) || revision < 1 ||
      supersedes !== (revision === 1 ? null : revision - 1)) throw new Error('Invalid revision link')
  if (typeof basis !== 'string' || !basis.trim()) throw new Error('Missing confirmation basis')
  if (!Array.isArray(scope) || !scope.length || !scope.every(isScopePath) ||
      new Set(scope).size !== scope.length) throw new Error('Invalid contract scope')
  validateDecision({id,rule,cases})
  return value
}

// Use the existing JSON number handling. Contract contents remain data.
export function parseContract(text) {
  return validateContract(parseDecisionJson(text))
}

export function readContract(path) {
  return parseContract(readFileSync(path,'utf8'))
}
