import test from 'node:test'
import assert from 'node:assert/strict'
import { readDecision } from './decision.mjs'

// Only the caller supplies executable code. Decision files are data.
export function regression(path, action) {
  const decision = readDecision(path)
  for (const {name, input, expected} of decision.cases) {
    test(decision.id + ' / ' + name, {timeout: 10000}, async () => {
      assert.deepStrictEqual(await action(structuredClone(input)), expected)
    })
  }
}
