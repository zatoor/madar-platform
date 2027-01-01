import { APIError, type Access, type CollectionBeforeValidateHook, type CollectionConfig, type Field, type PayloadRequest } from 'payload'
import { active, activeAccount, all, appActor, eq, idOf, lifecycleInstitution, operator, own, policyRows, protectedIdentity, tenantIds } from '@/lib/madar-tenancy'

const deny = () => false
const immutable = {update:deny}
const relation = (name:string, relationTo:'users'|'institutions'|'departments', required=true):Field =>
  ({name,type:'relationship',relationTo,required,index:true,maxDepth:0,access:immutable})
const status = (options:string[], defaultValue:string):Field =>
  ({name:'status',type:'select',required:true,options,defaultValue,index:true})
const text = (name:string,maxLength=120):Field => ({name,type:'text',maxLength})
const history:Field = {name:'history',type:'array',access:{create:deny,update:deny},fields:[
  {name:'status',type:'text',required:true},{name:'at',type:'date',required:true},{name:'actor',type:'text'},
]}
const lifecycle = [status(['pending','active','inactive'],'pending'),history]
const scopeFilter = (name:string, ids:string[]) => ids.length ? {[name]:{in:ids}} : false
const readTenant:Access = async ({req})=>scopeFilter('institution',await tenantIds(req))
const adminUpdate:Access = async ({req})=>scopeFilter('institution',await tenantIds(req,true))
const adminCreate:Access = async ({req,data})=>{
  const id=idOf(data?.institution)
  return !!id&&(await tenantIds(req,true)).includes(id)
}
const adminRecords = {read:adminUpdate,create:adminCreate,update:adminUpdate,delete:deny}
const invalid = (message:string):never=>{throw new APIError(message,400)}
const branding = ():Field[] => [
  {name:'logo',type:'upload',relationTo:'media',maxDepth:0},
  {name:'favicon',type:'upload',relationTo:'media',maxDepth:0},
  ...['primaryColor','accentColor'].map((name):Field=>({name,type:'text',validate:(v:unknown)=>!v||(typeof v==='string'&&/^#[\da-f]{6}$/i.test(v))||'Use a six-digit hex color.'})),
]
const language = (name:string):Field=>({name,type:'select',options:['ar','en'],defaultValue:'ar'})

export async function requireMember(req:PayloadRequest, institution:string, user:string, mustBeActive=false) {
  const [member]=await policyRows(req.payload,'institution-memberships',all(own(institution),eq('user',user)),req)
  if(!member || (mustBeActive&&!active(member,member.activatedAt,member.expiresAt)))invalid('An eligible institutional membership is required.')
}
export async function requireDepartment(req:PayloadRequest, institution:string, department:string) {
  const [doc]=await policyRows(req.payload,'departments',all(own(institution),eq('id',department)),req)
  if(!doc || doc.status!=='active')invalid('The department must be active and belong to the institution.')
}

function validate(kind:'department'|'membership'|'assignment'|'grant'|'configuration'):CollectionBeforeValidateHook {
  return async ({data,originalDoc,operation,req})=>{
    if(!data)return data
    const merged={...originalDoc,...data}
    const institution=idOf(merged.institution), user=idOf(merged.user), department=idOf(merged.department)
    if(operation==='update'&&req.context.madarLifecycle!=null){
      const actor=appActor(req.user)
      if(!actor||!user||!institution||await lifecycleInstitution(req)!==institution||
        await protectedIdentity(req.payload,institution,user,actor,req)||
        merged.role==='institution-administrator'||merged.role==='madar-super-admin'||
        !['active','inactive'].includes(originalDoc?.status)||
        !['active','inactive'].includes(data.status)||data.status===originalDoc?.status)
        throw new APIError('This lifecycle change is not allowed.',403)
      if(data.status==='active'&&(
        !originalDoc?.history?.some((entry:{status:string})=>entry.status==='active')||
        !await activeAccount(req.payload,user,req)||
        (kind==='membership'&&!active(merged,merged.activatedAt,merged.expiresAt))||
        (kind==='assignment'&&!active(merged,merged.startsAt,merged.endsAt))
      ))invalid('This record is not eligible for restoration.')
    }
    for(const key of ['institution','user','department','role']) {
      if(operation==='update'&&originalDoc&&key in data&&(key==='role'?data[key]!==originalDoc[key]:idOf(data[key])!==idOf(originalDoc[key])))invalid('Relationship and grant scope are immutable.')
    }
    const platform=kind==='grant'&&merged.role==='madar-super-admin'
    if(platform){
      if(institution||department)invalid('A MADAR operator cannot have an institutional grant scope.')
    }else{
      if(!institution) return invalid('Institution is required.')
      if(!(await policyRows(req.payload,'institutions',eq('id',institution),req)).length)invalid('Institution does not exist.')
      if(department&&merged.status!=='inactive')await requireDepartment(req,institution,department)
      else if(department&&!(await policyRows(req.payload,'departments',all(own(institution),eq('id',department)),req)).length)
        invalid('The department must belong to the institution.')
    }
    if(kind==='membership'||kind==='assignment'||kind==='grant'){
      if(!user)return invalid('User is required.')
      if(!(await policyRows(req.payload,'users',eq('id',user),req)).length)invalid('Application account does not exist.')
      if(kind!=='membership'&&institution)await requireMember(req,institution,user,merged.status==='active')
      if(kind==='grant'&&((merged.role==='department-manager')!==Boolean(department)))invalid('Only department managers require a department grant.')
      for(const [start,end] of [['activatedAt','expiresAt'],['startsAt','endsAt']]){
        if(merged[start]&&merged[end]&&Date.parse(merged[start])>=Date.parse(merged[end]))invalid('End date must be after the start date.')
      }
      return data
    }
    return data
  }
}

const recordStatus:NonNullable<NonNullable<CollectionConfig['hooks']>['beforeChange']>[number] = ({data,originalDoc,operation,req})=>{
  const previous=operation==='update'?originalDoc?.history??[]:[]
  const next=data.status??originalDoc?.status??'pending'
  data.history=operation==='create'||next!==originalDoc?.status
    ? [...previous,{status:next,at:new Date().toISOString(),actor:appActor(req.user)??'trusted-provisioning'}]
    : previous
  return data
}

export const Institutions:CollectionConfig = {
  slug:'institutions', admin:{useAsTitle:'name',group:'MADAR tenancy'},
  access:{
    read:async ({req})=>await operator(req)||scopeFilter('id',await tenantIds(req)),
    create:({req})=>operator(req),
    update:({req})=>operator(req),
    delete:deny,
  },
  fields:[
    {name:'name',type:'text',required:true,maxLength:160},
    {name:'slug',type:'slug',useAsSlug:'name',unique:true,required:true,index:true,access:immutable},
    {name:'type',type:'select',required:true,options:['university','company','government','other']},
    status(['pending','active','suspended'],'pending'),
    ...branding(),
    {name:'contact',type:'group',fields:[{name:'email',type:'email'},text('phone',40),text('address',300)]},
    language('defaultLanguage'),
    {name:'timezone',type:'text',defaultValue:'Asia/Amman',validate:(value:unknown)=>{
      if(!value)return true
      if(typeof value!=='string'||value.length>100)return 'Use a valid IANA timezone.'
      try{new Intl.DateTimeFormat('en',{timeZone:value});return true}catch{return 'Use a valid IANA timezone.'}
    }},
  ],
}

export const Departments:CollectionConfig = {
  slug:'departments',admin:{useAsTitle:'name',group:'MADAR tenancy'},
  access:{...adminRecords,read:readTenant},
  indexes:[{fields:['institution','code'],unique:true}],
  hooks:{beforeValidate:[validate('department')]},
  fields:[relation('institution','institutions'),{name:'name',type:'text',required:true,maxLength:120},
    {name:'code',type:'text',required:true,maxLength:30,hooks:{beforeValidate:[({value})=>typeof value==='string'?value.trim().toUpperCase():value]}},
    {name:'description',type:'textarea',maxLength:1500},status(['active','inactive'],'active')],
}

const ownOrAdmin:Access = async ({req})=>{
  const user=appActor(req.user)
  if(!user)return false
  const institutions=await tenantIds(req), admin=await tenantIds(req,true)
  if(!institutions.length)return false
  return {or:[all(eq('user',user),{institution:{in:institutions}}),{institution:{in:admin}}]}
}
const lifecycleUpdate:Access=async ({req})=>{
  const institution=await lifecycleInstitution(req)
  return institution?own(institution):false
}
const provisionOnly = {read:ownOrAdmin,create:deny,update:lifecycleUpdate,delete:deny}

export const InstitutionMemberships:CollectionConfig = {
  slug:'institution-memberships',admin:{group:'MADAR tenancy'},access:provisionOnly,
  indexes:[{fields:['institution','user'],unique:true}],
  hooks:{beforeValidate:[validate('membership')],beforeChange:[recordStatus]},
  fields:[relation('institution','institutions'),relation('user','users'),...lifecycle,
    {name:'activatedAt',type:'date',access:immutable},{name:'expiresAt',type:'date',access:immutable}],
}
export const DepartmentAssignments:CollectionConfig = {
  slug:'department-assignments',admin:{group:'MADAR tenancy'},access:provisionOnly,
  indexes:[{fields:['institution','department','user'],unique:true}],
  hooks:{beforeValidate:[validate('assignment')],beforeChange:[recordStatus]},
  fields:[relation('institution','institutions'),relation('department','departments'),relation('user','users'),...lifecycle,
    {name:'startsAt',type:'date',access:immutable},{name:'endsAt',type:'date',access:immutable}],
}
export const RoleGrants:CollectionConfig = {
  slug:'role-grants',admin:{group:'MADAR tenancy'},access:provisionOnly,
  hooks:{beforeValidate:[validate('grant')],beforeChange:[recordStatus]},
  fields:[relation('institution','institutions',false),relation('department','departments',false),relation('user','users'),
    {name:'role',type:'select',required:true,access:immutable,options:['employee','department-manager','evaluator','hr-administrator','institution-administrator','madar-super-admin']},
    ...lifecycle],
}
export const InstitutionConfigurations:CollectionConfig = {
  slug:'institution-configurations',admin:{group:'MADAR tenancy'},access:adminRecords,
  indexes:[{fields:['institution'],unique:true}],
  hooks:{beforeValidate:[validate('configuration')]},
  fields:[relation('institution','institutions'),
    {name:'branding',type:'group',fields:branding()},
    {name:'language',type:'group',fields:[language('default'),{name:'englishEnabled',type:'checkbox',defaultValue:false}]},
    {name:'theme',type:'select',options:['light','dark','system'],defaultValue:'system'},
    {name:'authentication',type:'group',fields:[{name:'desiredPolicy',type:'select',options:['password','enterprise-sso'],defaultValue:'password',admin:{description:'Policy preference only; enterprise SSO is not implemented.'}}]},
    {name:'ai',type:'group',fields:[{name:'generationEnabled',type:'checkbox',defaultValue:false}]},
    {name:'notifications',type:'group',fields:[{name:'emailEnabled',type:'checkbox',defaultValue:false}]},
    {name:'innovation',type:'group',fields:[{name:'notes',type:'textarea',maxLength:2500}]},
  ],
}
