// Standalone example. In your project import the actual export function.
export function exportIds({rows, excluded}) {
  const hidden = new Set(excluded)
  const seen = new Set()
  const result = []
  for (const id of rows) {
    if (hidden.has(id) || seen.has(id)) continue
    seen.add(id)
    result.push(id)
  }
  return result
}
