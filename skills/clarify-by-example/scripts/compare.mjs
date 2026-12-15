#!/usr/bin/env node
// Compare supplied JSON examples only. No project code or commands are executed.
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual as equal } from 'node:util'
import { pathToFileURL } from 'node:url'

function requireValue(ok, message) {
  if (!ok) throw new Error(message)
}

function fields(value, allowed, label) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value),
    label + ' must be an object')
  requireValue(Object.keys(value).every(k => allowed.includes(k)),
    label + ' contains an unknown field. Allowed fields are ' + allowed.join(', '))
}

const named = v => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 80

function validate(data) {
  fields(data, ['rules', 'chosen', 'cases'], 'Document')
  const { rules, chosen, cases } = data
  requireValue(Array.isArray(rules) && rules.length >= 2 && rules.length <= 12 &&
    rules.every(named) && new Set(rules).size === rules.length, 'Provide 2–12 distinct rule names')
  requireValue(chosen === undefined || rules.includes(chosen), 'chosen must name a rule')
  requireValue(Array.isArray(cases) && cases.length && cases.length <= 64, 'Provide 1–64 cases')
  const ids = new Set()
  for (const [i, row] of cases.entries()) {
    const label = 'Case ' + (i + 1)
    fields(row, ['id', 'input', 'outputs', 'answer', 'observed'], label)
    requireValue(named(row.id) && !ids.has(row.id), label + ' needs a unique, nonempty id')
    ids.add(row.id)
    requireValue(Object.hasOwn(row, 'input'), label + ' is missing input')
    requireValue(Array.isArray(row.outputs) && row.outputs.length === rules.length,
      label + ' needs one output per rule in rule order')
    requireValue(!Object.hasOwn(row, 'observed') || chosen !== undefined,
      'Set chosen before comparing observations')
    requireValue(!cases.slice(0, i).some(other => equal(row.input, other.input)),
      label + ' repeats an input. Include relevant state and action in input')
  }
}

// Prefer the smallest worst-case group, then the most separated pairs.
// Equal scores keep the author's order. This assumes no probabilities.
function nextCase(cases, remaining) {
  let best = null
  for (const row of cases) {
    const groups = []
    for (const i of remaining) {
      const group = groups.find(g => equal(row.outputs[g[0]], row.outputs[i]))
      if (group) group.push(i)
      else groups.push([i])
    }
    if (groups.length < 2) continue
    const worst = Math.max(...groups.map(g => g.length))
    const squares = groups.reduce((sum, g) => sum + g.length ** 2, 0)
    if (!best || worst < best.worst || (worst === best.worst && squares < best.squares)) {
      best = { id: row.id, groups, worst, squares }
    }
  }
  return best
}

// Each bit represents a different rule rejected by this example.
// Dynamic programming finds a minimum-cardinality cover of separable rivals.
function minimumChecks(rows, chosen) {
  const covers = new Map([[0, []]])
  let possible = 0
  for (const row of rows) {
    const mask = row.outputs.reduce((bits, output, i) =>
      equal(output, row.outputs[chosen]) ? bits : bits | (1 << i), 0)
    if (!mask) continue
    possible |= mask
    for (const [covered, ids] of [...covers]) {
      const combined = covered | mask
      const existing = covers.get(combined)
      if (!existing || ids.length + 1 < existing.length) covers.set(combined, [...ids, row.id])
    }
  }
  return { selected: covers.get(possible), possible }
}

export function compare(data) {
  validate(data)
  const { rules, cases, chosen } = data
  const names = indices => indices.map(i => rules[i])
  const indices = rules.map((_, i) => i)
  const compatible = field => indices.filter(i => cases.every(row =>
    !Object.hasOwn(row, field) || equal(row[field], row.outputs[i])))
  const remaining = compatible('answer')
  if (remaining.length === 0 || (chosen !== undefined && !remaining.includes(rules.indexOf(chosen)))) {
    return { status: 'conflict', compatibleWithAnswers: names(remaining) }
  }
  if (chosen === undefined) {
    const best = nextCase(cases, remaining)
    const status = best ? 'ask' : remaining.length === 1 ? 'one-candidate' : 'need-new-input'
    return { status, candidates: names(remaining), next: best?.id ?? null,
      outcomeGroups: best ? best.groups.map(names) : [] }
  }
  const index = rules.indexOf(chosen)
  const { selected, possible } = minimumChecks(cases, index)
  const indistinguishable = names(indices.filter(i => i !== index && !(possible & (1 << i))))
  const matches = [], mismatches = [], missing = []
  for (const row of cases) {
    if (!Object.hasOwn(row, 'observed')) missing.push(row.id)
    else if (equal(row.observed, row.outputs[index])) matches.push(row.id)
    else mismatches.push(row.id)
  }
  const status = mismatches.length ? 'mismatch' : !matches.length ? 'plan'
    : missing.length ? 'partial' : 'consistent'
  return { status, chosen, minimumChecks: selected, indistinguishable,
    matches, mismatches, missing, compatibleWithObservations: names(compatible('observed')) }
}

export function parse(text) {
  requireValue(Buffer.byteLength(text) <= 1024 * 1024, 'Input exceeds 1 MiB')
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''), (_, value) => {
      if (typeof value === 'number') {
        if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
          throw new RangeError('Use strings for large IDs and exact decimal values')
        }
        if (Object.is(value, -0)) return 0
      }
      return value
    })
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Input must be valid JSON')
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [file, ...extra] = process.argv.slice(2)
    requireValue(file && !extra.length, 'Usage: node compare.mjs FILE.json | node compare.mjs -')
    const result = compare(parse(readFileSync(file === '-' ? 0 : file, 'utf8')))
    console.log(JSON.stringify(result, null, 2))
    if (['conflict', 'mismatch'].includes(result.status)) process.exitCode = 1
  } catch (error) {
    console.error(error.code ? 'Cannot read input (' + error.code + ')' : error.message)
    process.exitCode = 2
  }
}
