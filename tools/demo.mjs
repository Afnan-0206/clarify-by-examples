import { readFileSync } from 'node:fs'
import { compare, parse } from '../skills/clarify-by-example/scripts/compare.mjs'

const file = new URL('../skills/clarify-by-example/examples/order-rules.json', import.meta.url)
const sample = parse(readFileSync(file, 'utf8'))
const [first, reversed, single] = sample.cases
console.log('Customer import  /  Which row should survive?\n')
console.log('A was updated more recently than B. Both rows share an email.')
console.log('Upload [A, B]. The customer chooses A.')
first.answer = 'A'
const remaining = compare(sample)
console.log('Two rules still fit that answer — ' + remaining.candidates.join(' and ') + '.')
console.log('\nReverse the order to [B, A]. Should B win because it arrived first,')
console.log('or A because it was updated most recently?')
console.log('The customer confirms the newest update wins.\n')

sample.chosen = 'newest'
reversed.answer = 'A'
function show(label, choose) {
  for (const row of sample.cases) row.observed = choose(row.input).id
  const result = compare(sample)
  console.log(label)
  for (const row of [first,reversed,single]) {
    const prefix = result.matches.includes(row.id) ? 'PASS' : 'FAIL'
    console.log('  ' + prefix + '  ' + row.id.padEnd(15) + 'expected A, got ' + row.observed)
  }
  return result
}
const old = show('Old implementation — keep the first row', rows => rows[0])
const fixed = show('\nFixed implementation — keep the newest row',
  rows => rows.reduce((a,b) => a.updated > b.updated ? a : b))
if (old.mismatches.join() !== 'newer-last' || fixed.status !== 'consistent') {
  throw new Error('Unexpected demo result')
}
console.log('\nThe reversed input catches the bug. Both implementations ran locally on sample data.')
