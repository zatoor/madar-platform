import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import type { User } from '../src/payload-types'
import { chooseScope, scopeContext, scopes } from '../src/lib/madar-tenancy'

const raw=process.argv.find(arg=>arg.startsWith('{"slugs":'))
if(!raw)throw new Error('Run this suite with CLI-verified disposable fixtures.')
const f=JSON.parse(raw) as Record<string,string>&{slugs:string[]}
const payload=await getPayload({config})
type TestUser=User&{collection:'users'}
async function actor(id:string):Promise<TestUser>{
  const user=await payload.findByID({collection:'users',id,overrideAccess:true,depth:0})
  return {...user,collection:'users'}
}
const [employee,employeeB,manager,evaluator,hr,admin,inactive,suspended]=await Promise.all(
  [f.employee,f.employeeB,f.manager,f.evaluator,f.hr,f.admin,f.inactive,f.suspendedUser].map(actor),
)
const opts=(user:TestUser, role:string, action?:string, slug=f.slugs[0])=>({
  user,overrideAccess:false as const,depth:0,context:{madarScope:`${slug}/${role}`,madarAction:action},
})
const forbidden=(error:unknown)=>typeof error==='object'&&error!=null&&'status' in error&&[400,403,404].includes(Number(error.status))
const baseline={title:{contains:'QA Idea'}}
let passed=0
async function check(label:string, run:()=>Promise<void>){
  await run()
  passed+=1
  console.info(`PASS ${label}`)
}

await check('institutions A/B can read only their own operational records, including counts',async()=>{
  const [a,b]=await Promise.all([payload.find({collection:'ideas',...opts(employee,'employee'),where:baseline}),payload.find({collection:'ideas',...opts(employeeB,'employee',undefined,f.slugs[1]),where:baseline})])
  assert.deepEqual(a.docs.map(d=>d.id).sort(),[f.ia,f.iu,f.done].sort())
  assert.deepEqual(b.docs.map(d=>d.id),[f.ib])
  assert.equal((await payload.count({collection:'ideas',...opts(employee,'employee'),where:{id:{equals:f.ib}}})).totalDocs,0)
})
await check('foreign and missing scopes deny operations',async()=>{
  assert.equal(chooseScope(await scopes(payload,employee),`${f.slugs[1]}/employee`),undefined)
  await assert.rejects(payload.findByID({collection:'ideas',id:f.ib,...opts(employee,'employee')}),forbidden)
  await assert.rejects(payload.findByID({collection:'ideas',id:f.ia,overrideAccess:false,user:employee}),forbidden)
})
await check('cross-tenant and same-tenant out-of-department updates are blocked',async()=>{
  for(const id of [f.cb,f.cu])await assert.rejects(payload.update({collection:'challenges',id,...opts(manager,'department-manager','close-challenge'),data:{closed:true}}),forbidden)
})
await check('cross-tenant deletion is blocked',async()=>{
  await assert.rejects(payload.delete({collection:'ideas',id:f.ib,...opts(admin,'institution-administrator')}),forbidden)
})
await check('inactive membership and suspended institution deny scope',async()=>{
  assert.deepEqual(await scopes(payload,inactive),[])
  assert.deepEqual(await scopes(payload,suspended),[])
  for(const user of [inactive,suspended])await assert.rejects(payload.findByID({collection:'ideas',id:f.ia,...opts(user,'employee')}),forbidden)
})
await check('evaluator queue includes assigned ideas only and conceals the author',async()=>{
  const rows=await payload.find({collection:'ideas',...opts(evaluator,'evaluator'),where:baseline})
  assert.deepEqual(rows.docs.map(d=>d.id),[f.ia])
  assert.equal(rows.docs[0].author,undefined)
  await assert.rejects(payload.update({collection:'ideas',id:f.iu,...opts(evaluator,'evaluator','evaluate'),data:{score:91,recommendation:'QA'}}),forbidden)
})
await check('HR reads eligible workflow records within institution only and cannot decide',async()=>{
  const rows=await payload.find({collection:'ideas',...opts(hr,'hr-administrator'),where:baseline})
  assert.deepEqual(rows.docs.map(d=>d.id),[f.done])
  await assert.rejects(payload.update({collection:'ideas',id:f.ia,...opts(hr,'hr-administrator','decide'),data:{decision:'approved',rationale:'QA'}}),forbidden)
})
await check('institution administrator cannot read or edit the other institution’s departments',async()=>{
  const result=await payload.find({collection:'departments',user:admin,overrideAccess:false})
  assert.ok(result.docs.some(d=>d.id===f.da))
  assert.ok(!result.docs.some(d=>d.id===f.db))
  await assert.rejects(payload.update({collection:'departments',id:f.db,user:admin,overrideAccess:false,data:{name:'Forbidden'}}),forbidden)
})
await check('no self-elevation, including from institution administrator to MADAR operator',async()=>{
  for(const user of [employee,admin])await assert.rejects(payload.create({collection:'role-grants',overrideAccess:false,user,data:{user:user.id,role:'madar-super-admin',status:'active'}}),forbidden)
})
await check('invalid cross-tenant links and mismatched department writes are rejected',async()=>{
  await assert.rejects(payload.create({collection:'ideas',...opts(employee,'employee','idea'),data:{title:'Forbidden',description:'Forbidden',institution:f.a,challenge:f.cb,owningDepartment:f.db}}),forbidden)
  await assert.rejects(payload.create({collection:'challenges',...opts(admin,'institution-administrator','challenge'),data:{title:'Forbidden',objective:'Forbidden',institution:f.a,owningDepartment:f.db,budget:0,deadline:new Date(Date.now()+100000).toISOString()}}),forbidden)
})
await check('CMS identity cannot use app domain or provisioning permissions',async()=>{
  const cms={collection:'admins',id:admin.id,email:'fixture@example.invalid',createdAt:admin.createdAt,updatedAt:admin.updatedAt} as const
  await assert.rejects(payload.findByID({collection:'ideas',id:f.ia,overrideAccess:false,user:cms,context:opts(admin,'institution-administrator').context}),forbidden)
  await assert.rejects(payload.update({collection:'users',id:employee.id,overrideAccess:false,user:cms,data:{role:'management'}}),forbidden)
})
await check('negative tests did not mutate existing fixture records',async()=>{
  const [idea,challenge]=await Promise.all([
    payload.findByID({collection:'ideas',id:f.ib,...opts(employeeB,'employee',undefined,f.slugs[1])}),
    payload.findByID({collection:'challenges',id:f.cb,...opts(employeeB,'employee',undefined,f.slugs[1])}),
  ])
  assert.equal(idea.id,f.ib)
  assert.equal(challenge.closed,false)
})
await check('authorized challenge, submission, assignment, score, decision, actuals, reward, and closure all save',async()=>{
  const scope=(await scopes(payload,manager))[0]
  assert.ok(scope)
  const suffix=Date.now()
  const challenge=await payload.create({collection:'challenges',...opts(manager,'department-manager','challenge'),data:{institution:f.a,owningDepartment:f.da,title:`QA positive ${suffix}`,objective:'QA positive workflow',budget:0,deadline:new Date(Date.now()+1000000).toISOString()}})
  const idea=await payload.create({collection:'ideas',...opts(employee,'employee','idea'),data:{institution:f.a,owningDepartment:f.da,challenge:challenge.id,title:`QA positive ${suffix}`,description:'QA positive workflow'}})
  await payload.update({collection:'ideas',id:idea.id,...opts(manager,'department-manager','assign-evaluator'),data:{assignedEvaluator:evaluator.id}})
  const reviewed=await payload.update({collection:'ideas',id:idea.id,...opts(evaluator,'evaluator','evaluate'),data:{score:90,recommendation:'QA evaluation'}})
  assert.equal(reviewed.score,90)
  const managed={user:manager,overrideAccess:false as const}
  await payload.update({collection:'ideas',id:idea.id,...managed,context:scopeContext(scope,'decide'),data:{decision:'approved',rationale:'QA rationale'}})
  await payload.update({collection:'ideas',id:idea.id,...managed,context:scopeContext(scope,'complete'),data:{completed:true,savings:120,cost:20}})
  const reward=await payload.update({collection:'ideas',id:idea.id,...opts(hr,'hr-administrator','reward'),data:{rewardApproved:true}})
  assert.equal(reward.rewardApproved,true)
  const closed=await payload.update({collection:'challenges',id:challenge.id,...opts(manager,'department-manager','close-challenge'),data:{closed:true}})
  assert.equal(closed.closed,true)
})
console.info(`${passed} managed Payload authorization checks passed.`)
await payload.destroy()
