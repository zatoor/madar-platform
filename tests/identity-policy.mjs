import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountEnabled, canStartSession, chooseScope, lifecycleContext, lifecycleInstitution, operator, protectedIdentity, scopes } from '../src/lib/madar-tenancy.ts'
import { loginRetryAfter, sameOriginJSON } from '../src/lib/madar-request.ts'

const user={id:'staff',collection:'users',role:'hr'}
const admin={id:'admin-actor',collection:'users'}
const platform={id:'ops',collection:'users'}
function fixture(){
  const rows={
    users:[{id:user.id},{id:admin.id},{id:platform.id}],
    institutions:[{id:'a',slug:'a',name:'A',status:'active'},{id:'b',slug:'b',name:'B',status:'active'}],
    'institution-memberships':[
      {institution:'a',user:user.id,status:'active'},
      {institution:'b',user:user.id,status:'active'},
      {institution:'a',user:admin.id,status:'active'},
    ],
    'role-grants':[
      {institution:'a',user:user.id,role:'employee',status:'active'},
      {institution:'b',user:user.id,role:'department-manager',department:'b1',status:'active'},
      {institution:'a',user:admin.id,role:'institution-administrator',status:'active'},
      {user:platform.id,role:'madar-super-admin',status:'active'},
    ],
    'department-assignments':[{institution:'b',user:user.id,department:'b1',status:'active'}],
    departments:[{id:'b1',institution:'b',name:'B1',status:'active'}],
  }
  function matches(doc,where){
    return Object.entries(where).every(([key,value])=>{
      if(key==='and')return value.every(part=>matches(doc,part))
      if(key==='or')return value.some(part=>matches(doc,part))
      if('equals' in value)return doc[key]===value.equals
      if('in' in value)return value.in.includes(doc[key])
      throw new Error(`Unsupported test filter: ${key}`)
    })
  }
  return {rows,payload:{find:async ({collection,where})=>({docs:rows[collection].filter(doc=>matches(doc,where))})}}
}

test('only current grants choose role and institution, not legacy label or a foreign scope',async ()=>{
  const {payload}=fixture()
  const available=await scopes(payload,user)
  assert.deepEqual(available.map(row=>row.role),['employee','department-manager'])
  assert.equal(chooseScope(available,'a/hr-administrator'),undefined)
  assert.equal(chooseScope(available,'b/employee'),undefined)
  assert.equal(chooseScope(available,'b/department-manager')?.departments[0].id,'b1')
})

test('a membership revocation and a grant revocation apply on the next check with the same identity',async ()=>{
  const {payload,rows}=fixture()
  rows['institution-memberships'][0].status='inactive'
  assert.deepEqual((await scopes(payload,user)).map(row=>row.institution),['b'])
  rows['role-grants'][1].status='inactive'
  assert.deepEqual(await scopes(payload,user),[])
  assert.equal(await canStartSession(payload,user,{payload,user}),false)
})

test('expired assignment, inactive department and suspended institution deny just the affected scope',async ()=>{
  const {payload,rows}=fixture()
  rows['department-assignments'][0].endsAt='2000-01-01'
  assert.deepEqual((await scopes(payload,user)).map(row=>row.institution),['a'])
  delete rows['department-assignments'][0].endsAt
  rows.departments[0].status='inactive'
  assert.deepEqual((await scopes(payload,user)).map(row=>row.institution),['a'])
  rows.institutions[0].status='suspended'
  assert.deepEqual(await scopes(payload,user),[])
})

test('account suspension and CMS/platform identity separation',async ()=>{
  const {payload,rows}=fixture()
  assert.equal(accountEnabled(rows.users[0]),true)
  assert.equal(await canStartSession(payload,user,{payload,user}),true)
  rows.users[0].accountStatus='suspended'
  assert.equal(await canStartSession(payload,user,{payload,user}),false)
  assert.deepEqual(await scopes(payload,{...admin,collection:'admins'}),[])
  assert.equal(await operator({payload,user:platform}),true)
  assert.deepEqual(await scopes(payload,platform),[])
  rows.users[2].accountStatus='suspended'
  assert.equal(await operator({payload,user:platform}),false)
})

test('lifecycle capability needs a current administrator and is lost in JSON serialization',async ()=>{
  const {payload,rows}=fixture()
  const [scope]=await scopes(payload,admin)
  const context=lifecycleContext(scope)
  assert.equal(await lifecycleInstitution({payload,user:admin,context}),'a')
  assert.equal(await lifecycleInstitution({payload,user,context}),undefined)
  assert.equal(await lifecycleInstitution({payload,user:admin,context:JSON.parse(JSON.stringify(context))}),undefined)
  assert.equal(await protectedIdentity(payload,'a',admin.id,admin.id),true)
  assert.equal(await protectedIdentity(payload,'a',platform.id,admin.id),true)
  assert.equal(await protectedIdentity(payload,'a',user.id,admin.id),false)
  rows['role-grants'][2].status='inactive'
  assert.equal(await lifecycleInstitution({payload,user:admin,context}),undefined)
})

test('CSRF guard rejects cross-site, sibling, form and opaque origins',()=>{
  const headers={'content-type':'application/json',origin:'https://app.example.invalid','sec-fetch-site':'same-origin'}
  const request=(overrides)=>new Request('https://app.example.invalid/session',{method:'POST',headers:{...headers,...overrides}})
  assert.equal(sameOriginJSON(request({})),true)
  for(const site of ['cross-site','same-site','none']) assert.equal(sameOriginJSON(request({'sec-fetch-site':site})),false)
  assert.equal(sameOriginJSON(request({origin:'null'})),false)
  assert.equal(sameOriginJSON(request({'content-type':'application/x-www-form-urlencoded'})),false)
})

test('per-account and total request limits reset at window expiry',()=>{
  for(let i=0;i<5;i++)assert.equal(loginRetryAfter('unknown@example.invalid',1),0)
  assert.equal(loginRetryAfter('unknown@example.invalid',1),60)
  for(let i=0;i<115;i++)assert.equal(loginRetryAfter(`${i}@example.invalid`,1),0)
  assert.equal(loginRetryAfter('another@example.invalid',1),60)
  assert.equal(loginRetryAfter('unknown@example.invalid',60_001),0)
})
