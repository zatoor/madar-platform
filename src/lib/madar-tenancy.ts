import { type Payload, type PayloadRequest, type Where } from 'payload'
import type { MadarRole } from './madar-roles'
import type { User } from '@/payload-types'

export const institutionalRoles = ['employee','department-manager','evaluator','hr-administrator','institution-administrator','madar-super-admin'] as const
export type InstitutionalRole = typeof institutionalRoles[number]
export const viewFor = {
  employee:'employee', 'department-manager':'management', evaluator:'evaluator',
  'hr-administrator':'hr', 'institution-administrator':'management',
} as const satisfies Record<Exclude<InstitutionalRole,'madar-super-admin'>,MadarRole>

export const idOf = (value: unknown): User['id'] | undefined =>
  typeof value==='string'&&value ? value :
    value&&typeof value==='object'&&'id' in value&&typeof value.id==='string' ? value.id : undefined
export const own = (institution: string): Where => ({institution:{equals:institution}})
export const eq = (field:string, value:string|boolean):Where => ({[field]:{equals:value}})
export const all = (...where:Where[]):Where => ({and:where})
export const active = (row: {status?:unknown}, start?:unknown, end?:unknown, now=Date.now()) =>
  row.status==='active' && (start==null || (typeof start==='string' && Date.parse(start)<=now)) &&
  (end==null || (typeof end==='string' && Date.parse(end)>now))

type Actor = {collection?:unknown;id?:unknown}|null|undefined
export const appActor = (user: Actor) => user?.collection==='users' ? idOf(user) : undefined
export const accountEnabled = (user: {accountStatus?:unknown} | undefined) =>
  !!user && (user.accountStatus==null || user.accountStatus==='active')

// Only used to resolve authority and validate relationships. Never returned as application data.
export async function policyRows<T extends 'institutions'|'institution-memberships'|'department-assignments'|'departments'|'role-grants'|'institution-configurations'|'users'|'ideas'|'challenges'|'media'>(
  payload:Payload, collection:T, where:Where, req?:PayloadRequest,
) {
  return (await payload.find({collection,where,req,overrideAccess:true,depth:0,pagination:false})).docs
}

export async function scopes(payload:Payload, user:Actor, req?:PayloadRequest) {
  const account=appActor(user)
  if(!account||!await activeAccount(payload,account,req))return []
  if(await hasPlatformGrant(payload,account,req))return []
  const memberships=await policyRows(payload,'institution-memberships',eq('user',account),req)
  const ids=memberships.filter(m=>active(m,m.activatedAt,m.expiresAt)).map(m=>idOf(m.institution)).filter((id):id is string=>!!id)
  if(!ids.length)return []
  const grants=await policyRows(payload,'role-grants',all(eq('user',account),eq('status','active'),{institution:{in:ids}}),req)
  const institutions=await policyRows(payload,'institutions',all(eq('status','active'),{id:{in:ids}}),req)
  const assignments=grants.some(g=>g.role==='department-manager') ? await policyRows(payload,'department-assignments',all(eq('user',account),{institution:{in:ids}}),req) : []
  const departmentIds=assignments.filter(a=>active(a,a.startsAt,a.endsAt)).map(a=>idOf(a.department)).filter((id):id is string=>!!id)
  const departments=departmentIds.length ? await policyRows(payload,'departments',all(eq('status','active'),{id:{in:departmentIds}}),req) : []
  return institutions.flatMap(i=>Object.entries(viewFor).flatMap(([r,view])=>{
    const relevant=grants.filter(g=>g.role===r&&idOf(g.institution)===i.id)
    const allowed=departments.filter(d=>idOf(d.institution)===i.id&&assignments.some(a=>idOf(a.institution)===i.id&&idOf(a.department)===d.id&&active(a,a.startsAt,a.endsAt))&&relevant.some(g=>idOf(g.department)===d.id))
    if(!relevant.length || (r==='department-manager'&&!allowed.length))return []
    return [{institution:i.id, name:i.name, slug:i.slug, role:r as keyof typeof viewFor, view, departments:allowed.map(d=>({id:d.id,name:d.name}))}]
  }))
}

export type TenantScope = Awaited<ReturnType<typeof scopes>>[number]
export const scopeKey = (scope:TenantScope) => `${scope.slug}/${scope.role}`
export const scopeContext = (scope:TenantScope, action?:string) => ({madarScope:scopeKey(scope),madarAction:action})
export const chooseScope = (available:TenantScope[], key:unknown) =>
  typeof key==='string' && key.length<=240 ? available.find(s=>scopeKey(s)===key) : undefined

const requestScopes = new WeakMap<PayloadRequest,ReturnType<typeof scopes>>()
function authorized(req:PayloadRequest) {
  let result=requestScopes.get(req)
  if(!result){result=scopes(req.payload,req.user,req);requestScopes.set(req,result)}
  return result
}
export async function workflowScope(req:PayloadRequest) {
  if(typeof req.context.madarScope!=='string')return undefined
  return chooseScope(await authorized(req),req.context.madarScope)
}
export async function tenantIds(req:PayloadRequest, adminOnly=false) {
  return [...new Set((await authorized(req)).filter(s=>!adminOnly||s.role==='institution-administrator').map(s=>s.institution))]
}
export async function operator(req:PayloadRequest) {
  const user=appActor(req.user)
  return !!user&&await activeAccount(req.payload,user,req)&&await hasPlatformGrant(req.payload,user,req)
}
export async function activeAccount(payload:Payload,user:string,req?:PayloadRequest) {
  const [account]=await policyRows(payload,'users',eq('id',user),req)
  return accountEnabled(account)
}

export async function canStartSession(payload:Payload,user:Actor,req:PayloadRequest) {
  const id=appActor(user)
  return !!id&&((await scopes(payload,user,req)).length>0 ||
    (await activeAccount(payload,id,req)&&await hasPlatformGrant(payload,id,req)))
}

// Local-only capability. JSON, GraphQL variables and MCP input cannot represent this symbol.
const lifecycleCapability=Symbol('madar institutional lifecycle')
export const lifecycleContext = (scope:TenantScope) => ({...scopeContext(scope),madarLifecycle:lifecycleCapability})
export async function lifecycleInstitution(req:PayloadRequest) {
  if(req.context.madarLifecycle!==lifecycleCapability)return undefined
  const scope=await workflowScope(req)
  return scope?.role==='institution-administrator'?scope.institution:undefined
}
export async function protectedIdentity(payload:Payload,institution:string,user:string,actor:string,req?:PayloadRequest) {
  if(user===actor)return true
  const grants=await policyRows(payload,'role-grants',all(eq('user',user),
    {or:[all(own(institution),eq('role','institution-administrator')),eq('role','madar-super-admin')]}),req)
  return grants.some(g=>g.status!=='inactive')
}
async function hasPlatformGrant(payload:Payload,user:string,req?:PayloadRequest) {
  const rows=await policyRows(payload,'role-grants',all(eq('user',user),eq('role','madar-super-admin'),eq('status','active')),req)
  return rows.some(g=>!idOf(g.institution)&&!idOf(g.department))
}

export function workflowRows(scope:TenantScope, user:string, collection:'ideas'|'challenges'):Where|false {
  const tenant=own(scope.institution)
  if(scope.role==='institution-administrator')return tenant
  if(scope.role==='department-manager')return all(tenant,{owningDepartment:{in:scope.departments.map(d=>d.id)}})
  if(collection==='challenges')return scope.role==='employee'?all(tenant,{closed:{not_equals:true}},{deadline:{greater_than:new Date().toISOString()}}):false
  if(scope.role==='employee')return all(tenant,eq('author',user))
  if(scope.role==='evaluator')return all(tenant,eq('assignedEvaluator',user))
  if(scope.role==='hr-administrator')return all(tenant,eq('completed',true),eq('decision','approved'))
  return false
}
