// Confirmed policy for this fictional application, not inferred from the ticket:
// Published public items are available to anyone; workspace items require membership.
// Drafts are never downloadable, including by members.
export function canDownload(resource,user) {
  return resource.published === true &&
    (resource.visibility==='public' ||
      (resource.visibility==='workspace' && user?.workspaces?.includes(resource.workspace)===true))
}
