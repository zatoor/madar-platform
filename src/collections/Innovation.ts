import { APIError, type Access, type CollectionConfig, type Field, type FieldAccess, type PayloadRequest } from 'payload'
import { activeAccount, all, appActor, eq, idOf, own, policyRows, workflowRows, workflowScope } from '@/lib/madar-tenancy'
import { requireDepartment, requireMember } from './Institutions'

const issued: FieldAccess = () => false
const serverOwned={create:issued,update:issued}
const operatorFields = (...actions:string[]) => ({create:issued,update:(({req})=>actions.includes(String(req.context.madarAction))) as FieldAccess})
const fail = (message:string):never=>{throw new APIError(message,403)}
const ownership:Field[] = [
  {name:'institution',type:'relationship',relationTo:'institutions',maxDepth:0,index:true,access:{update:issued}},
  {name:'owningDepartment',type:'relationship',relationTo:'departments',maxDepth:0,index:true,access:{update:issued}},
]
const readRows = (collection:'ideas'|'challenges'):Access => async ({req})=>{
  const scope=await workflowScope(req), user=appActor(req.user)
  return scope&&user ? workflowRows(scope,user,collection) : false
}
const manager = (role:string) => role==='department-manager'||role==='institution-administrator'

async function ownershipOf(req:PayloadRequest, data:Record<string,unknown>, original?:Record<string,unknown>) {
  const institution=idOf(data.institution??original?.institution), department=idOf(data.owningDepartment??original?.owningDepartment)
  if(!institution)return fail('An institution is required. Unmapped legacy records must be reviewed first.')
  if(original&&idOf(original.institution)&&(idOf(original.institution)!==institution||
    idOf(original.owningDepartment)!==department))fail('Ownership cannot be moved.')
  if(('institution' in data&&!idOf(data.institution))||('owningDepartment' in data&&original?.owningDepartment&&!idOf(data.owningDepartment)))fail('Ownership cannot be removed.')
  const [tenant]=await policyRows(req.payload,'institutions',eq('id',institution),req)
  if(tenant?.status!=='active')fail('The institution is not active.')
  if(department)await requireDepartment(req,institution,department)
  return {institution,department}
}

async function assigned(req:PayloadRequest, institution:string, user:string) {
  if(!await activeAccount(req.payload,user,req))fail('The assignee must have an active application account.')
  await requireMember(req,institution,user,true)
  if(!(await policyRows(req.payload,'role-grants',all(own(institution),eq('user',user),eq('role','evaluator'),eq('status','active')),req)).length)fail('The assignee must hold an active evaluator grant.')
}

export const Challenges: CollectionConfig = {
  slug:'challenges',
  admin:{useAsTitle:'title'},
  access:{
    read:readRows('challenges'),
    create:async ({req})=>{
      const scope=await workflowScope(req)
      return !!scope&&manager(scope.role)&&req.context.madarAction==='challenge'
    },
    update:async ({req})=>{
      const scope=await workflowScope(req), user=appActor(req.user)
      return scope&&user&&manager(scope.role)&&req.context.madarAction==='close-challenge' ? workflowRows(scope,user,'challenges') : false
    },
    delete:()=>false,
  },
  hooks:{beforeChange:[async ({data,originalDoc,operation,req})=>{
    const {institution,department}=await ownershipOf(req,data,originalDoc)
    if(req.user){
      const scope=await workflowScope(req)
      if(!scope||scope.institution!==institution||!manager(scope.role)||
        (scope.role==='department-manager'&&!scope.departments.some(d=>d.id===department)))fail('Challenge outside management scope.')
      if(operation==='update'){
        if(data.closed!==true||originalDoc?.closed)fail('Only closing an open challenge is permitted.')
        return {...data,closed:true}
      }
    }
    return data
  }]},
  fields:[
    ...ownership,
    {name:'title',type:'text',required:true,maxLength:120,access:{update:issued}},
    {name:'objective',type:'textarea',required:true,maxLength:2500,access:{update:issued}},
    {name:'deadline',type:'date',required:true,access:{update:issued}},
    {name:'department',type:'text',maxLength:100,access:{update:issued}},
    {name:'budget',type:'number',required:true,min:0,max:1000000000,access:{update:issued,read:async ({req})=>manager((await workflowScope(req))?.role??'')}},
    {name:'closed',type:'checkbox',defaultValue:false},
  ],
}

export const Ideas: CollectionConfig = {
  slug:'ideas',
  admin:{useAsTitle:'title'},
  access:{
    create:async ({req})=>req.context.madarAction==='idea'&&(await workflowScope(req))?.role==='employee',
    read:readRows('ideas'),
    update:async ({req})=>{
      const scope=await workflowScope(req), user=appActor(req.user), action=req.context.madarAction
      if(!scope||!user)return false
      const where=workflowRows(scope,user,'ideas')
      if(!where)return false
      if(scope.role==='evaluator'&&action==='evaluate')return all(where,{score:{exists:false}})
      if(manager(scope.role)&&['decide','complete','assign-evaluator'].includes(String(action)))return where
      if(scope.role==='hr-administrator'&&action==='reward')return all(where,{rewardApproved:{not_equals:true}})
      return false
    },
    delete:()=>false,
  },
  hooks:{
    beforeChange:[async ({data, operation, originalDoc, req})=>{
      const {institution,department}=await ownershipOf(req,data,originalDoc)
      const user=appActor(req.user), scope=await workflowScope(req), action=req.context.madarAction
      if(req.user&&(!scope||!user||scope.institution!==institution))fail('Institution access denied.')
      if(operation==='create'||!originalDoc?.institution){
        const author=user??idOf(data.author??originalDoc?.author)
        if(!author)return fail('An author is required.')
        await requireMember(req,institution,author,Boolean(user))
        if(idOf(data.challenge??originalDoc?.challenge)){
          const [challenge]=await policyRows(req.payload,'challenges',all(own(institution),eq('id',idOf(data.challenge??originalDoc?.challenge)!)),req)
          if(!challenge||idOf(challenge.owningDepartment)!==department||(user&&(challenge.closed||Date.parse(challenge.deadline)<=Date.now())))fail('The linked challenge is ineligible.')
        }else if(user&&department)fail('Standalone submissions do not inherit an unverified department.')
        if(!user&&idOf(data.assignedEvaluator))await assigned(req,institution,idOf(data.assignedEvaluator)!)
        data.author=author
        return data
      }
      if(!user){
        if(idOf(data.assignedEvaluator))await assigned(req,institution,idOf(data.assignedEvaluator)!)
        return {...data,institution,owningDepartment:department}
      }
      if(scope?.role==='department-manager'&&!scope.departments.some(d=>d.id===department))fail('Idea outside department scope.')
      if(action==='assign-evaluator'&&manager(scope?.role??'')){
        const evaluator=idOf(data.assignedEvaluator)
        if(!evaluator||evaluator===idOf(originalDoc.author)||originalDoc.score!=null)return fail('Select an eligible reviewer before scoring.')
        await assigned(req,institution,evaluator)
        return {...data,assignedEvaluator:evaluator}
      } else if(action==='evaluate'&&scope?.role==='evaluator'){
        if(user!==idOf(originalDoc.assignedEvaluator)||originalDoc.score!=null||!Number.isInteger(data.score)||!data.recommendation?.trim())fail('An assigned evaluation needs a score and recommendation.')
        return {...data,reviewer:user,reviewedAt:new Date().toISOString()}
      } else if(action==='decide'&&manager(scope?.role??'')){
        if(originalDoc?.score==null||originalDoc?.decision||!data.rationale?.trim()||!['approved','declined'].includes(data.decision))throw new APIError('Only a reviewed idea can receive a decision.',400)
        return {...data,decider:user,decidedAt:new Date().toISOString()}
      } else if(action==='complete'&&manager(scope?.role??'')){
        if(data.completed!==true||originalDoc?.decision!=='approved'||originalDoc.completed||data.savings==null||data.cost==null)throw new APIError('Record actual costs and savings for an approved initiative.',400)
        return data
      } else if(action==='reward'&&scope?.role==='hr-administrator'){
        if(data.rewardApproved!==true||!originalDoc?.completed||originalDoc.rewardApproved||!(originalDoc.savings>originalDoc.cost)) throw new APIError('An eligible completed initiative is required.',400)
        return {...data,rewardApprover:user,rewardApprovedAt:new Date().toISOString()}
      }
      return fail('Workflow action denied.')
    }],
  },
  fields:[
    ...ownership,
    {name:'assignedEvaluator',type:'relationship',relationTo:'users',maxDepth:0,index:true,access:{...operatorFields('assign-evaluator'),read:async ({req})=>manager((await workflowScope(req))?.role??'')}},
    {name:'title',type:'text',required:true,maxLength:120,access:{update:()=>false}},
    {name:'description',type:'textarea',required:true,maxLength:3000,access:{update:issued,read:async ({req})=>(await workflowScope(req))?.role!=='hr-administrator'}},
    {name:'challenge',type:'relationship',relationTo:'challenges',maxDepth:0,access:{update:()=>false}},
    {name:'author',type:'relationship',relationTo:'users',maxDepth:0,access:{
      create:()=>false,update:()=>false,
      read:({req,doc})=>!!appActor(req.user)&&idOf(doc?.author)===appActor(req.user),
    }},
    {name:'score',type:'number',min:0,max:100,access:operatorFields('evaluate')},
    {name:'recommendation',type:'textarea',maxLength:1500,access:{...operatorFields('evaluate'),read:async ({req})=>(await workflowScope(req))?.role!=='hr-administrator'}},
    {name:'reviewer',type:'relationship',relationTo:'users',maxDepth:0,access:{...serverOwned,read:issued}},
    {name:'reviewedAt',type:'date',access:{create:issued,update:()=>false}},
    {name:'decision',type:'select',options:['approved','declined'],access:operatorFields('decide')},
    {name:'rationale',type:'textarea',maxLength:1500,access:{...operatorFields('decide'),read:async ({req})=>(await workflowScope(req))?.role!=='hr-administrator'}},
    {name:'decider',type:'relationship',relationTo:'users',maxDepth:0,access:{...serverOwned,read:issued}},
    {name:'decidedAt',type:'date',access:{create:issued,update:()=>false}},
    {name:'completed',type:'checkbox',defaultValue:false,access:operatorFields('complete')},
    {name:'savings',type:'number',min:0,max:1000000000,access:operatorFields('complete')},
    {name:'cost',type:'number',min:0,max:1000000000,access:operatorFields('complete')},
    {name:'rewardApproved',type:'checkbox',defaultValue:false,access:operatorFields('reward')},
    {name:'rewardApprover',type:'relationship',relationTo:'users',maxDepth:0,access:{...serverOwned,read:issued}},
    {name:'rewardApprovedAt',type:'date',access:{create:issued,update:()=>false}},
  ],
}
