import { redirect } from 'next/navigation'
import { createPayloadRequest } from 'payload'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import Workspace, { SignOut, type IdentityEntry } from '@/components/MadarWorkspace'
import SignIn from './MadarSignIn'
import { InstitutionMark, Surface } from './MadarInstitutionUI'
import { chooseScope, eq, idOf, operator, own, policyRows, scopeContext, scopeKey, scopes } from '@/lib/madar-tenancy'
import { languageOf, roleName, ui, workspaceHref, type WorkspaceChoice } from './madar-workspace-model'

export type WorkspaceSearch={scope?:string|string[];role?:string|string[];lang?:string|string[];view?:string|string[];record?:string|string[]}

export default async function WorkspaceSurface({query,slug}:{query:WorkspaceSearch;slug?:string}) {
  const language=languageOf(query.lang)
  const user=await appAuth.currentUser()
  if(!user){
    if(slug)return <SignIn institutionSlug={slug} language={language}/>
    redirect(language==='en'?'/login?lang=en':'/login')
  }
  const payload=await getPayloadClient()
  const available=await scopes(payload,user)
  if(!slug&&!available.length&&await operator(await createPayloadRequest({payload,user})))redirect(language==='en'?'/platform?lang=en':'/platform')
  const matching=slug?available.filter(scope=>scope.slug===slug):available
  const key=slug?(typeof query.role==='string'?`${slug}/${query.role}`:query.role):query.scope
  const scope=key===undefined?(matching.length===1?matching[0]:undefined):chooseScope(matching,key)
  if(scope&&!slug)redirect(workspaceHref(scope.slug,scope.role,query.lang===undefined?undefined:language))
  const institutions=available.length?(await payload.find({
    collection:'institutions',user,overrideAccess:false,depth:0,pagination:false,
    where:{id:{in:[...new Set(available.map(item=>item.institution))]}},
    select:{name:true,logo:true,primaryColor:true,accentColor:true,defaultLanguage:true,timezone:true},
  })).docs:[]
  const logos=institutions.map(item=>idOf(item.logo)).filter((id):id is string=>!!id)
  const media=logos.length?(await payload.find({collection:'media',user,overrideAccess:false,depth:0,pagination:false,where:{id:{in:logos}},select:{url:true}})).docs:[]
  const choices:WorkspaceChoice[]=available.map(item=>{
    const institution=institutions.find(row=>row.id===item.institution)
    return {key:scopeKey(item),slug:item.slug,role:item.role,name:item.name,logo:media.find(row=>row.id===idOf(institution?.logo))?.url,primary:institution?.primaryColor,accent:institution?.accentColor}
  })
  if(!scope){
    const hasMatch=!!matching.length
    const displayed=slug&&hasMatch?choices.filter(item=>item.slug===slug):choices
    const brand=slug&&hasMatch?displayed[0]:undefined
    return <Surface language={language}><main className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
      <div className="rounded-xl border border-line bg-panel p-5 sm:p-8">
        <InstitutionMark brand={brand}/>
        <h1 className="mt-5 text-2xl font-bold">{brand?.name??ui(language,'مساحات العمل','Workspaces')}</h1>
      <p className="mt-2 text-sm leading-7 text-muted">{slug&&(!hasMatch||key!==undefined)?ui(language,'هذه المساحة غير متاحة لحسابك. يلزم وجود عضوية نشطة وصلاحية مناسبة.','This workspace is not available to your account. An active membership and valid permissions are required.'):!displayed.length?ui(language,'لا توجد مساحات عمل نشطة مرتبطة بهذا الحساب.','This account has no active institutional workspaces.'):ui(language,'اختر مساحة عمل ودورًا من الصلاحيات المتاحة لحسابك.','Choose a workspace and role from the access available to your account.')}</p>
        <div className="my-5 grid gap-2">{displayed.map(item=><a key={item.key} className="flex min-h-14 items-center gap-3 rounded-lg border border-line p-2 text-sm font-semibold hover:bg-soft" href={workspaceHref(item.slug,item.role,language)}><InstitutionMark brand={item} small/><span className="min-w-0 wrap-anywhere">{item.name}<span className="block text-muted">{roleName(item.role,language)}</span></span></a>)}</div>
        {slug&&<a href={language==='en'?'/workspace?lang=en':'/workspace'} className="me-3 inline-flex min-h-11 items-center text-sm font-bold text-accent underline">{ui(language,'جميع مساحاتي','All my workspaces')}</a>}<SignOut language={language}/>
      </div>
    </main></Surface>
  }
  const role=scope.view
  const options={user,overrideAccess:false as const,depth:0,limit:100,sort:'-createdAt',context:scopeContext(scope)}
  const [ideas,challenges,users,evaluators,departments,configuration]=await Promise.all([
    payload.find({collection:'ideas',...options}),
    role==='employee'||role==='management'?payload.find({collection:'challenges',...options}):null,
    role==='hr'?payload.find({collection:'users',...options,select:{name:true,email:true,role:true}}):null,
    role==='management'?payload.find({collection:'users',...options,select:{name:true}}):null,
    payload.find({collection:'departments',...options,where:{and:[own(scope.institution),eq('status','active')]},select:{name:true}}),
    policyRows(payload,'institution-configurations',own(scope.institution)),
  ])
  const institution=institutions.find(row=>row.id===scope.institution)
  const config=configuration[0]
  const preferredLanguage=query.lang===undefined?languageOf(config?.language?.default??institution?.defaultLanguage):language
  let identity:IdentityEntry[]|undefined
  if(scope.role==='institution-administrator'){
    const identityOpts={...options,where:own(scope.institution)}
    const [members,grants,assignments,directory]=await Promise.all([
      payload.find({collection:'institution-memberships',...identityOpts}),
      payload.find({collection:'role-grants',...identityOpts}),
      payload.find({collection:'department-assignments',...identityOpts}),
      payload.find({collection:'users',...options,context:{...options.context,madarDirectory:true},select:{name:true,email:true,accountStatus:true}}),
    ])
    const protectedGrants=await policyRows(payload,'role-grants',{and:[
      {user:{in:directory.docs.map(person=>person.id)}},{status:{not_equals:'inactive'}},
      {or:[eq('role','madar-super-admin'),{and:[own(scope.institution),eq('role','institution-administrator')]}]},
    ]})
    identity=members.docs.flatMap(member=>{
      const person=directory.docs.find(row=>row.id===idOf(member.user))
      if(!person)return []
      const toEntry=(row:{id:string;status:string;history?:{status:string;at:string}[]|null},label:string,action:IdentityEntry['records'][number]['action'])=>({
        id:row.id,status:row.status,label,action,restorable:row.history?.some(event=>event.status==='active')===true,
        history:row.history?.map(({status,at})=>({status,at})),
      })
      return [{
        ...person,locked:person.id===user.id||protectedGrants.some(g=>idOf(g.user)===person.id),
        records:[
          toEntry(member,ui(preferredLanguage,'عضوية المؤسسة','Institution membership'),'membership-status'),
          ...grants.docs.filter(g=>idOf(g.user)===person.id).map(g=>toEntry(g,
            `${g.role==='madar-super-admin'?ui(preferredLanguage,'مشغّل المنصة','Platform operator'):roleName(g.role,preferredLanguage)}${g.department?` · ${departments.docs.find(d=>d.id===idOf(g.department))?.name??ui(preferredLanguage,'قسم غير نشط','Inactive department')}`:''}`,
            'role-grant-status')),
          ...assignments.docs.filter(a=>idOf(a.user)===person.id).map(a=>toEntry(a,
            `${ui(preferredLanguage,'تعيين القسم','Department assignment')} · ${departments.docs.find(d=>d.id===idOf(a.department))?.name??ui(preferredLanguage,'قسم غير نشط','Inactive department')}`,'department-assignment-status')),
        ],
      }]
    })
  }
  const now=Date.now()
  const departmentNames=new Map((scope.role==='department-manager'?scope.departments:departments.docs).map(d=>[d.id,d.name]))
  const challengeTitles=new Map(challenges?.docs.map(c=>[c.id,c.title]))
  const evaluatorNames=new Map(evaluators?.docs.map(e=>[e.id,e.name]))
  const selected=choices.find(item=>item.key===scopeKey(scope))!
  const customLogo=idOf(config?.branding?.logo)
  const logo=customLogo?(await payload.find({collection:'media',user,overrideAccess:false,depth:0,limit:1,where:eq('id',customLogo),select:{url:true}})).docs[0]?.url:undefined
  return <Workspace aiConfigured={configuration[0]?.ai?.generationEnabled===true&&Boolean(process.env.APP_OPENAI_API_KEY?.trim())} key={`${user.id}/${scopeKey(scope)}`} name={user.name} role={role}
    tenant={{key:scopeKey(scope),choices,brand:{...selected,logo:logo??selected.logo,primary:config?.branding?.primaryColor??selected.primary,accent:config?.branding?.accentColor??selected.accent},language:preferredLanguage,role:scope.role,initialView:typeof query.view==='string'?query.view:undefined,initialIdea:typeof query.record==='string'&&query.record.length<=100?query.record:undefined,departments:scope.role==='department-manager'?scope.departments:departments.docs,allowUnowned:scope.role==='institution-administrator',evaluators:evaluators?.docs??[],identity,profileEmail:user.email,appearance:config?.theme??'light',timezone:institution?.timezone,defaultLanguage:config?.language?.default??institution?.defaultLanguage,englishEnabled:config?.language?.englishEnabled===true,aiOptIn:config?.ai?.generationEnabled===true}}
    ideas={ideas.docs.map(idea=>{
      const {id,title,score,createdAt,reviewedAt,decision,completed,savings,cost,rewardApproved,rewardApprovedAt}=idea
      if(role==='hr')return {id,title,description:'',decision,completed,savings,cost,rewardApproved,rewardApprovedAt,reviewedAt,decidedAt:idea.decidedAt}
      const owningDepartment=idOf(idea.owningDepartment)
      const department=departmentNames.get(owningDepartment??'')
      const challengeId=idOf(idea.challenge)
      const base={id,title,description:idea.description??'',score,createdAt,reviewedAt,department,challengeLinked:!!challengeId}
      if(role==='evaluator')return {...base,recommendation:idea.recommendation,awaitingManagement:score!=null&&!decision}
      const assignedEvaluator=role==='management'?idOf(idea.assignedEvaluator):undefined
      return {...base,departmentId:role==='management'&&department!==undefined?owningDepartment:undefined,decision,rationale:decision?idea.rationale:undefined,decidedAt:idea.decidedAt,completed,savings,cost,rewardApproved,rewardApprovedAt,
        challengeId,challengeTitle:challengeTitles.get(challengeId??''),assignedEvaluator,evaluatorName:evaluatorNames.get(assignedEvaluator??''),
        recommendation:role==='management'?idea.recommendation:undefined,submittedBy:role==='employee'&&idOf(idea.author)===user.id?user.name:undefined}
    })}
    challenges={(challenges?.docs??[]).map(({id,title,objective,department,owningDepartment,budget,deadline,closed})=>({id,title,objective,department:departments.docs.find(d=>d.id===idOf(owningDepartment))?.name??department,departmentId:idOf(owningDepartment),budget,deadline,closed,open:!closed&&new Date(deadline).getTime()>now}))}
    people={(users?.docs??[]).map(({id,name,email,role})=>({id,name,email,role}))}/>
}
