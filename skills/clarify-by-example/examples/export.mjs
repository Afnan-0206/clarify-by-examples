// Standalone example. In your project import the actual export function.
export function exportIds({rows, excluded}) {
  return rows.filter(id => !excluded.includes(id))
}
