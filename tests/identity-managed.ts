import assert from 'node:assert/strict'
import { createPayloadRequest, getPayload } from 'payload'
import config from '../src/payload.config'
import { lifecycleContext, lifecycleInstitution, scopeContext, scopes } from '../src/lib/madar-tenancy'

// Read-only authorization verification against existing, explicitly named QA fixtures.
const tag=process.argv.find(arg=>/^madar-qa-[a-f0-9]{8}$/.test(arg))
if(!tag)throw new Error('Supply the existing QA fixture tag.')
const payload=await getPayload({config})
const forbidden=(error:unknown)=>typeof error==='object'&&error!=null&&'status' in error&&[403,404].includes(Number(error.status))
try{
  const actor=async(name:string)=>{
    const email=`${tag}-${name}@example.invalid`
    const {docs:[user]}=await payload.find({collection:'users',overrideAccess:true,depth:0,limit:1,where:{email:{equals:email}}})
    assert.ok(user,`Missing QA account: ${name}`)
    return {...user,collection:'users' as const}
  }
  const [employee,employeeB,admin,inactive,suspended]=await Promise.all(['employee','employee-b','admin','inactive','suspended'].map(actor))
  const [[a],[b],[institutionAdmin]]=await Promise.all([scopes(payload,employee),scopes(payload,employeeB),scopes(payload,admin)])
  assert.equal(a?.slug,`${tag}-a`)
  assert.equal(b?.slug,`${tag}-b`)
  assert.equal(institutionAdmin?.role,'institution-administrator')
  console.info('PASS scopes resolve from two managed institutions')

  assert.deepEqual(await scopes(payload,inactive),[])
  assert.deepEqual(await scopes(payload,suspended),[])
  console.info('PASS inactive membership and suspended institution')

  for(const [user,mine,theirs] of [[employee,a,b],[employeeB,b,a]] as const){
    const rows=await payload.find({collection:'ideas',user,overrideAccess:false,depth:0,context:scopeContext(mine)})
    assert.ok(rows.docs.length)
    assert.ok(rows.docs.every(row=>row.institution===mine.institution))
    await assert.rejects(payload.find({collection:'ideas',user,overrideAccess:false,context:scopeContext(theirs)}),forbidden)
  }
  console.info('PASS scoped workflow reads and cross-institution denial')

  const context=lifecycleContext(institutionAdmin)
  const opts={user:admin,overrideAccess:false,depth:0}
  const req=await createPayloadRequest({payload,user:admin})
  req.context=context
  assert.equal(await lifecycleInstitution(req),a.institution)
  const {docs:members}=await payload.find({collection:'institution-memberships',...opts})
  const foreign=await payload.find({collection:'institution-memberships',user:employeeB,overrideAccess:false,depth:0})
  assert.ok(members.length>0&&members.every(row=>row.institution===a.institution))
  assert.ok(foreign.docs[0]?.institution===b.institution)
  await assert.rejects(payload.update({collection:'institution-memberships',id:foreign.docs[0].id,...opts,context,data:{status:'inactive'}}),forbidden)
  await assert.rejects(payload.update({collection:'institution-memberships',id:members[0].id,...opts,context:JSON.parse(JSON.stringify(context)),data:{status:'inactive'}}),forbidden)
  console.info('PASS lifecycle writes deny foreign institution and missing internal capability')
}finally{
  await payload.destroy()
}
