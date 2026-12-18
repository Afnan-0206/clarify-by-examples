import { regression } from '../scripts/regression.mjs'
import { exportIds } from './export.mjs'

regression(new URL('./export.json', import.meta.url), exportIds)
