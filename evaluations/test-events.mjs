// Parse the structured test stream rather than treating any failure as detection.
import { run } from 'node:test'
import { resolve } from 'node:path'

const files = process.argv.slice(2).map(p => resolve(p))
if (!files.length) throw Error('No test files')
const result = {passed:0, assertions:0, otherFailures:0, skipped:0}
for await (const {type,data} of run({ files, concurrency:4, timeout:5000 })) {
  if (type !== 'test:pass' && type !== 'test:fail') continue
  if (data.skip || data.todo) { result.skipped++; continue }
  const error = data.details?.error
  if (error?.failureType === 'subtestsFailed') continue
  if (type === 'test:pass') {
    if (data.details?.type !== 'suite') result.passed++
  } else if (error?.cause?.code === 'ERR_ASSERTION') result.assertions++
  else result.otherFailures++
}
console.log(JSON.stringify(result))
