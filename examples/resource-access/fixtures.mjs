// Entirely synthetic tenant and resource IDs. No external services or accounts.
export const resources = Object.freeze([
  Object.freeze({id:'public-guide',workspace:'community',visibility:'public',published:true}),
  Object.freeze({id:'a-notes',workspace:'alpha',visibility:'workspace',published:true}),
  Object.freeze({id:'b-notes',workspace:'beta',visibility:'workspace',published:true}),
  Object.freeze({id:'a-draft',workspace:'alpha',visibility:'workspace',published:false}),
  Object.freeze({id:'private-draft',workspace:'beta',visibility:'public',published:false})
])
export const users = Object.freeze({
  alpha:Object.freeze({id:'student-a',workspaces:Object.freeze(['alpha'])}),
  beta:Object.freeze({id:'student-b',workspaces:Object.freeze(['beta'])}),
  anonymous:null
})
