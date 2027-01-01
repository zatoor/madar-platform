// Explicit opt-in: this creates real, prominently named fixture records in the connected store.
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

assert.equal(process.env.MADAR_FIXTURE_STORE,'approved-test-store','Never seed an unapproved store.')
const tag=process.env.MADAR_RESUME_TENANTS??`madar-qa-${randomBytes(4).toString('hex')}`
assert.match(tag,/^madar-qa-[a-f0-9]{8}$/)
const tmp=mkdtempSync(join(tmpdir(),'madar-fixture-'))
function cli(operation,input){
  const path=join(tmp,'input.json')
  writeFileSync(path,JSON.stringify(input),{mode:0o600})
  const output=JSON.parse(execFileSync('pnpm',['exec','payload',operation,'--input',`@${path}`],{encoding:'utf8',stdio:['ignore','pipe','inherit']}))
  assert.ok(output.success&&(!output.result?.errors||output.result.errors.length===0),`Fixture command failed: ${operation} ${input.slug??''}`)
  return output.result
}
function create(slug,data){
  if(!data.length)return []
  const result=cli('createDocuments',{slug,documents:data.map(item=>({data:item}))})
  const docs=result.docs
  assert.equal(docs?.length,data.length,`Unexpected fixture response (${slug}): ${Object.keys(result)}`)
  const ids=docs.map(doc=>doc.id)
  const verified=cli('findDocuments',{slug,where:{id:{in:ids}},select:{id:true},limit:100})
  assert.deepEqual(verified.docs.map(d=>d.id).sort(),ids.slice().sort())
  return ids
}
function ensure(slug,data,query,keys){
  const rows=cli('findDocuments',{slug,where:query,limit:100,select:Object.fromEntries(keys.map(k=>[k,true]))}).docs
  const identity=row=>JSON.stringify(keys.map(k=>row[k]??null))
  const map=new Map(rows.map(row=>[identity(row),row.id]))
  assert.equal(map.size,rows.length,'Ambiguous fixture keys')
  const missing=data.filter(row=>!map.has(identity(row)))
  const created=create(slug,missing)
  missing.forEach((row,i)=>map.set(identity(row),created[i]))
  return data.map(row=>map.get(identity(row)))
}
try{
  const slugs=['a','b','suspended'].map(d=>`${tag}-${d}`)
  const existing=cli('findDocuments',{slug:'institutions',where:{slug:{in:slugs}},limit:3,select:{slug:true}})
  assert.ok(existing.docs.length===0||existing.docs.length===3,'Partial fixture institution batch; reconcile before retrying.')
  const [a,b,suspended]=existing.docs.length
    ? slugs.map(slug=>existing.docs.find(d=>d.slug===slug).id)
    : create('institutions',slugs.map((slug,i)=>({slug,name:`QA fixture — ${slug}`,type:'other',status:i===2?'suspended':'active'})))
  const where={institution:{in:[a,b,suspended]}}
  const [da,other,db]=ensure('departments',[[a,'A'],[a,'OTHER'],[b,'B']].map(([institution,code])=>({institution,code,name:`QA ${code}`,status:'active'})),where,['institution','code'])
  const kinds=['employee','employee-b','manager','evaluator','hr','admin','inactive','suspended','operator']
  const accounts=kinds.map((kind)=>({name:`QA ${kind}`,email:`${tag}-${kind}@example.invalid`,password:randomBytes(24).toString('hex')}))
  const ids=ensure('users',accounts,{email:{in:accounts.map(a=>a.email)}},['email'])
  const [employee,employeeB,manager,evaluator,hr,admin,inactive,suspendedUser,operator]=ids
  ensure('institution-memberships',ids.slice(0,-1).map((user,i)=>({user,institution:i===1?b:i===7?suspended:a,status:i===6?'inactive':'active',expiresAt:new Date(Date.now()+3600000).toISOString()})),where,['institution','user'])
  ensure('department-assignments',[{user:manager,institution:a,department:da,status:'active'}],where,['institution','department','user'])
  ensure('role-grants',[
    {user:employee,institution:a,role:'employee',status:'active'},
    {user:employeeB,institution:b,role:'employee',status:'active'},
    {user:manager,institution:a,department:da,role:'department-manager',status:'active'},
    {user:evaluator,institution:a,role:'evaluator',status:'active'},
    {user:hr,institution:a,role:'hr-administrator',status:'active'},
    {user:admin,institution:a,role:'institution-administrator',status:'active'},
    {user:suspendedUser,institution:suspended,role:'employee',status:'active'},
    // Do not create a standing platform grant in the shared fixture store.
  ],where,['institution','department','user','role'])
  const deadline=new Date(Date.now()+86400000).toISOString()
  const [ca,cu,cb]=ensure('challenges',[[a,da],[a,other],[b,db]].map(([institution,owningDepartment],i)=>({title:`QA Challenge ${i}`,objective:'Authorization fixture only.',institution,owningDepartment,budget:1,deadline})),where,['institution','title'])
  const [ia,iu,ib,done]=ensure('ideas',[
    {institution:a,owningDepartment:da,challenge:ca,author:employee,assignedEvaluator:evaluator},
    {institution:a,owningDepartment:other,challenge:cu,author:employee},
    {institution:b,owningDepartment:db,challenge:cb,author:employeeB},
    {institution:a,owningDepartment:da,challenge:ca,author:employee,score:82,decision:'approved',completed:true,savings:100,cost:30},
  ].map((item,i)=>({...item,title:`QA Idea ${i}`,description:'Authorization fixture only.'})),where,['institution','title'])
  const path=join(tmp,'run.json')
  writeFileSync(path,JSON.stringify({scriptPath:'tests/tenant-authorization.ts',scriptArgs:[JSON.stringify({slugs,a,b,da,other,db,ca,cu,cb,ia,iu,ib,done,employee,employeeB,manager,evaluator,hr,admin,inactive,suspendedUser,operator})]}),{mode:0o600})
  execFileSync('pnpm',['exec','payload','run','--input',`@${path}`],{stdio:'inherit'})
}finally{rmSync(tmp,{recursive:true,force:true})}
