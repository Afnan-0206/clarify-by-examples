import {canDownload} from './policy.mjs'

// This is the actual reference feature for the fictional example.
export function downloadableIds({resources,user}) {
  const seen=new Set()
  return resources.filter(resource=>{
    if (!canDownload(resource,user) || seen.has(resource.id)) return false
    seen.add(resource.id)
    return true
  }).map(resource=>resource.id)
}

// Deliberately faulty implementation, only for demonstrating a regression.
export function publishedOnlyIds({resources}) {
  return [...new Set(resources.filter(resource=>resource.published).map(resource=>resource.id))]
}
