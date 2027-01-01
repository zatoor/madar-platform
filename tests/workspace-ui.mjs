import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Compile the actual presentation components in this isolated process. No
// fixture routes, database mutations, browser auth, or server modules are used.
const source=new URL('../src/',import.meta.url).href
const extensions=['.ts','.tsx']
function resolveSource(url) {
  return [url,...extensions.map(ext=>url+ext)].find(candidate=>existsSync(fileURLToPath(candidate)))
}
const hooks=registerHooks({
  resolve(specifier,context,next) {
    const alias=specifier.startsWith('@/')
    const local=context.parentURL?.startsWith(source)&&specifier.startsWith('.')
    if(alias||local){
      const url=resolveSource(new URL(alias?specifier.slice(2):specifier,alias?source:context.parentURL).href)
      if(url?.startsWith(source)&&extensions.some(ext=>url.endsWith(ext)))return {url,shortCircuit:true}
    }
    return next(specifier,context)
  },
  load(url,context,next) {
    if(url.startsWith(source)&&extensions.some(ext=>url.endsWith(ext))){
      const fileName=fileURLToPath(url)
      const result=ts.transpileModule(readFileSync(fileName,'utf8'),{fileName,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}})
      return {format:'commonjs',source:result.outputText,shortCircuit:true}
    }
    return next(url,context)
  },
})
const require=createRequire(import.meta.url)
const {AppRouterContext}=require('next/dist/shared/lib/app-router-context.shared-runtime')
const Workspace=require('../src/components/MadarWorkspace.tsx').default
const SignIn=require('../src/components/MadarSignIn.tsx').default
const Preview=require('../src/components/MadarWorkspacePreview.tsx').default
const Platform=require('../src/components/MadarPlatformWorkspace.tsx').default
const {ProjectPreview}=require('../src/components/MadarProjectPreview.tsx')
const {ideaStage}=require('../src/components/MadarIdeaWorkflow.tsx')
const {financial,summarize,rewardCandidate}=require('../src/components/madar-outcomes.ts')
const {Outcomes}=require('../src/components/MadarOutcomes.tsx')
const {InvitationPanel}=require('../src/components/MadarInstitutionPages.tsx')
const {validSlug,workspaceHref,roleNavigation,viewForRole}=require('../src/components/madar-workspace-model.ts')
const {workspaceActivity}=require('../src/components/madar-communications.ts')
const {NotificationCenter,InternalCommunication}=require('../src/components/MadarCommunications.tsx')
hooks.deregister()

const a={key:'ui-qa-a/institution-administrator',slug:'ui-qa-a',role:'institution-administrator',name:'UI TEST Institution A',primary:'#6846a5'}
const b={key:'ui-qa-b/employee',slug:'ui-qa-b',role:'employee',name:'UI TEST Institution B',primary:'#408068'}
const issue=(letter)=>({id:`idea-${letter}`,title:`UI TEST Activity ${letter}`,description:`UI TEST scope ${letter}`,score:80,reviewedAt:'2026-01-01T12:00:00.000Z'})
const tenant=(brand,appearance,language,choices)=>({key:brand.key,role:brand.role,brand,appearance,language,choices,departments:[],evaluators:[],allowUnowned:brand===a,identity:brand===a?[]:undefined,englishEnabled:true,aiOptIn:false})

test('institution activity projects only scoped titles, date and destination; evaluator and HR get narrow categories',()=>{
  const now=Date.parse('2026-03-10T00:00:00Z')
  const idea={...issue('A'),recommendation:'PRIVATE-NOTE',description:'RESTRICTED-BODY',rationale:'PRIVATE-DECISION',decision:'approved',createdAt:'2026-01-01T00:00:00Z',completed:true,rewardApproved:true}
  const input={ideas:[idea],challenges:[{id:'challenge-a',title:'Scoped challenge',deadline:'2026-03-12T01:00:00Z',open:true}],now}
  const employee=workspaceActivity({...input,role:'employee'})
  assert.ok(employee.some(item=>item.view==='ideas'&&item.record===idea.id))
  assert.ok(employee.some(item=>item.view==='challenges'&&item.record==='challenge-a'&&item.isDue))
  assert.deepEqual([...new Set(workspaceActivity({...input,role:'evaluator'}).map(item=>item.category))],['evaluations'])
  assert.deepEqual([...new Set(workspaceActivity({...input,role:'hr-administrator'}).map(item=>item.category))],['recognition'])
  assert.doesNotMatch(JSON.stringify(employee),/PRIVATE|RESTRICTED|unread|sample-task/)
  assert.deepEqual(workspaceActivity({role:'department-manager',ideas:[],challenges:[]}),[])
})

test('live communications show no invented unread data, interactive delivery or sample announcements',()=>{
  const props={language:'en',timezone:'UTC',open:()=>{}}
  const live=renderToStaticMarkup(createElement(NotificationCenter,{...props,feed:{status:'ready',items:[]}}))
  assert.match(live,/No notification delivery or read tracking is connected/)
  assert.doesNotMatch(live,/Mark all as read|Read status|Sample inbox/)
  assert.match(renderToStaticMarkup(createElement(NotificationCenter,{...props,feed:{status:'loading'}})),/aria-busy="true"/)
  assert.match(renderToStaticMarkup(createElement(NotificationCenter,{...props,feed:{status:'error'}})),/role="alert"/)
  const communication=role=>renderToStaticMarkup(createElement(InternalCommunication,{...props,role,departments:[],entries:[{id:'example',title:'Fictional sample should not leak',body:'demo'}]}))
  assert.match(communication('department-manager'),/Manage announcements/)
  assert.doesNotMatch(communication('employee'),/Manage announcements|Fictional sample should not leak/)
  assert.match(communication('employee'),/authorized announcement feed is not connected/)
})

test('each institution role gets a bell without inventing a live unread count',()=>{
  for(const role of Object.keys(roleNavigation)){
    assert.equal(viewForRole(role,'notifications'),'notifications')
    assert.equal(viewForRole(role,'communications'),'communications')
  }
  const html=renderToStaticMarkup(createElement(Workspace,{name:'Staff',role:'employee',ideas:[issue('A')],challenges:[],people:[],tenant:{...tenant(b,'light','en',[b]),initialView:'notifications'}}))
  assert.match(html,/data-notification-bell=""/)
  assert.match(html,/aria-label="Notifications"/)
  assert.doesNotMatch(html,/Notifications, unread|Mark all as read/)
})

test('platform uses the shared system appearance without exposing institutional workflows',()=>{
  const html=renderToStaticMarkup(createElement(Platform,{language:'en',name:'Operator',rows:[],total:0}))
  assert.match(html,/data-appearance="system"/)
  assert.match(html,/Platform scope only/)
  assert.match(html,/aria-label="Appearance"/)
  assert.match(html,/aria-current="page"/)
  assert.doesNotMatch(html,/Projects &amp; delivery|My innovation history|preview-role/)
})

test('the navy and slate palette preserves light tokens, separates surfaces and meets contrast targets',()=>{
  const css=readFileSync(new URL('../src/app/(frontend)/madar-theme.css',import.meta.url),'utf8')
  function token(name,mode='dark'){
    const match=css.match(new RegExp(`--madar-${name}: (?:light-dark\\((#[\\da-f]+), (#[\\da-f]+)\\)|(#[\\da-f]+));`,'i'))
    assert.ok(match,name)
    return match[3]??match[mode==='light'?1:2]
  }
  function luminance(hex){
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=0.04045?n/12.92:((n+.055)/1.055)**2.4)
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
  }
  const contrast=(a,b)=>{const values=[luminance(token(a)),luminance(token(b))].sort((x,y)=>x-y);return (values[1]+.05)/(values[0]+.05)}
  for(const [name,value] of [['canvas','#f8f7f4'],['panel','#ffffff'],['line','#e9e6ed'],['ink','#25232b'],['muted','#6b6574'],['accent','#6846a5'],['soft','#eee7f7'],['positive','#236451'],['warning','#8c401f'],['cta','#6846a5'],['on-cta','#fff']])assert.equal(token(name,'light'),value)
  for(const [name,value] of [['canvas','#101722'],['chrome','#151f2d'],['panel','#1b2636'],['soft','#222f40'],['elevated','#29384a'],['cta','#a78bfa'],['chart-gain','#55c2b8'],['chart-cost','#6fa8dc'],['warning','#e6b566']])assert.equal(token(name),value)
  const surfaces=['rail','canvas','inset','chrome','panel','soft','elevated']
  for(const [i,surface] of surfaces.entries()){
    const [r,g,b]=token(surface).slice(1).match(/../g).map(hex=>parseInt(hex,16))
    assert.ok(r<g&&g<b,`${surface} stays in the navy/slate family`)
    if(i>0)assert.ok(luminance(token(surfaces[i-1]))<luminance(token(surface)),`${surface} is lighter than ${surfaces[i-1]}`)
  }
  for(const bg of [...surfaces,'hero','selection'])for(const fg of ['ink','muted','accent','info','positive','warning','danger'])assert.ok(contrast(fg,bg)>=4.5,`${fg} on ${bg}`)
  for(const [fg,bg] of [['on-cta','cta'],['positive','positive-fill'],['danger','danger-fill'],['disabled','inset']])assert.ok(contrast(fg,bg)>=4.5,`${fg} on ${bg}`)
  for(const [fg,bg] of [['focus','panel'],['control-edge','inset'],['control-edge','elevated'],['selection-edge','selection'],...['chart-cost','chart-gain','chart-loss','chart-other','chart-done'].map(fg=>[fg,'chart-track'])])assert.ok(contrast(fg,bg)>=3,`${fg} on ${bg}`)
})

test('renders two independent workspace scopes with actual role shells, colors and directions',()=>{
  const first=renderToStaticMarkup(createElement(Workspace,{name:'UI TEST Admin',role:'management',ideas:[issue('A')],challenges:[],people:[],tenant:tenant(a,'light','ar',[a,b])}))
  assert.match(first,/dir="rtl" lang="ar"/)
  assert.match(first,/data-appearance="light"/)
  assert.match(first,/UI TEST Institution A/)
  assert.match(first,/UI TEST Activity A/)
  assert.doesNotMatch(first,/UI TEST Activity B/)
  assert.match(first,/border-block-end-color:#6846a5/)
  assert.match(first,/\/institutions\/ui-qa-b\?role=employee/)
  assert.match(first,/الموظفون والعضويات/)
  const second=renderToStaticMarkup(createElement(Workspace,{name:'UI TEST Employee',role:'employee',ideas:[issue('B')],challenges:[],people:[],tenant:tenant(b,'dark','en',[b])}))
  assert.match(second,/dir="ltr" lang="en"/)
  assert.match(second,/data-appearance="dark"/)
  assert.match(second,/UI TEST Activity B/)
  assert.match(second,/border-block-end-color:#408068/)
  assert.match(second,/My ideas/)
  assert.doesNotMatch(second,/UI TEST Institution A|UI TEST Activity A|Employees &amp; memberships|Institution settings|\/institutions\/ui-qa-a/)
})

test('role navigation distinguishes staff, evaluator, HR, department and institution tasks',()=>{
  const ids=role=>roleNavigation[role].map(item=>item[0])
  assert.ok(ids('institution-administrator').includes('settings'))
  assert.ok(ids('department-manager').includes('departments'))
  assert.ok(!ids('department-manager').includes('identity'))
  assert.ok(ids('evaluator').includes('reviewed'))
  assert.ok(!ids('evaluator').includes('reward'))
  assert.ok(ids('hr-administrator').includes('paid'))
  assert.ok(!ids('hr-administrator').includes('assign'))
  assert.ok(ids('employee').includes('idea'))
  assert.equal(viewForRole('employee','invitations'),'home')
  assert.equal(viewForRole('institution-administrator','invitations'),'invitations')
  assert.equal(viewForRole('department-manager','challenge'),'challenge')
  for(const group of Object.values(roleNavigation))assert.equal(new Set(group.map(item=>item[0])).size,group.length)
})

test('workspace URLs are scoped and login offers only the isolated demo entry',()=>{
  assert.equal(workspaceHref('ui-qa-a','evaluator','ar'),'/institutions/ui-qa-a?role=evaluator&lang=ar')
  assert.equal(workspaceHref('ألف',undefined,'en'),'/institutions/%D8%A3%D9%84%D9%81?lang=en')
  assert.equal(validSlug('../workspace'),false)
  const html=renderToStaticMarkup(createElement(SignIn,{institutionSlug:'ui-qa-b',language:'en'}))
  assert.match(html,/ui-qa-b/)
  assert.match(html,/dir="ltr" lang="en"/)
  assert.doesNotMatch(html,/href="\/(?:demo|preview)\b|name="role"/)
  assert.match(html,/href="\/workspace\/preview\?lang=en"[^>]*>.*Enter Demo Account/)
  const arabic=renderToStaticMarkup(createElement(SignIn))
  assert.match(arabic,/href="\/workspace\/preview"/)
  assert.match(arabic,/الدخول بحساب تجريبي/)
  assert.match(html,/data-appearance="light"/)
  assert.match(html,/src="[^"]*(?:\/|%2F)madar-orbit\.webp/)
})

const campaigns=[
  {id:'open',title:'Open fixture challenge',objective:'Open objective',deadline:'2099-06-01T23:59:59.999Z',open:true,budget:25},
  {id:'closed',title:'Closed fixture challenge',objective:'Closed objective',deadline:'2099-07-01T23:59:59.999Z',open:false,closed:true,budget:50},
]
const workspaceMarkup=(brand,role,initialView,props={})=>renderToStaticMarkup(createElement(AppRouterContext.Provider,{value:{refresh(){}}},createElement(Workspace,{
  name:'Fixture',role,ideas:[],people:[],challenges:campaigns,tenant:{...tenant(brand,'light','en',[brand]),initialView},...props,
})))

test('managers see scoped challenge status filters and the current launch fields',()=>{
  const catalog=workspaceMarkup(a,'management','challenges')
  assert.match(catalog,/Open fixture challenge/)
  assert.match(catalog,/Closed fixture challenge/)
  assert.match(catalog,/Challenge status/)
  const form=workspaceMarkup(a,'management','challenge')
  for(const field of ['title','objective','owningDepartment','deadline','budget'])assert.match(form,new RegExp(`name="${field}"`))
  assert.match(form,/Drafts and scheduled publishing are unavailable/)
})

test('employees browse only open challenges and submit through the existing idea fields',()=>{
  const catalog=workspaceMarkup(b,'employee','challenges')
  assert.match(catalog,/Open fixture challenge/)
  assert.doesNotMatch(catalog,/Closed fixture challenge|Launch a challenge|Challenge status/)
  const form=workspaceMarkup(b,'employee','idea')
  assert.match(form,/Independent idea/)
  assert.match(form,/option value="open"/)
  assert.doesNotMatch(form,/option value="closed"|name="(?:problem|solution|benefits|resources|difficulty)"/)
  assert.match(form,/one description/)
})

test('evaluator and HR navigation cannot open challenge or employee compose views',()=>{
  for(const [role,view] of [['evaluator','evaluator'],['hr-administrator','hr']]){
    const brand={...b,role,key:`${b.slug}/${role}`}
    for(const attempted of ['challenges','challenge','idea']){
      const html=workspaceMarkup(brand,view,attempted)
      assert.doesNotMatch(html,/Open fixture challenge|name="owningDepartment"|name="challenge"/)
    }
  }
})

test('isolated Preview uses sample selectors and emits no live workspace navigation or sign-out',()=>{
  const html=renderToStaticMarkup(createElement(Preview,{initialRole:'department-manager',builtAt:Date.UTC(2026,5,1)}))
  assert.match(html,/وضع المعاينة/)
  assert.match(html,/وضع تجريبي — بيانات افتراضية/)
  assert.match(html,/preview-institution/)
  assert.match(html,/preview-role/)
  assert.match(html,/تقليص وقت الانتظار/)
  assert.doesNotMatch(html,/مختبرات أقل استهلاكًا|href="\/institutions\/|تسجيل الخروج/)
})

const workflowIdea={
  id:'case',title:'Fixture proposal',description:'Saved description is one field',score:0,
  createdAt:'2026-02-01T12:00:00Z',reviewedAt:'2026-02-04T12:00:00Z',
  department:'Fixture department',challengeId:'open',challengeTitle:'Open fixture challenge',
  recommendation:'PRIVATE_RECOMMENDATION',rationale:'DECISION_RATIONALE',assignedEvaluator:'ev',
  evaluatorName:'AUTHORIZED_EVALUATOR',
}

function detail(brand,role,view,idea,preview=false){
  return workspaceMarkup(brand,role,view,{preview,ideas:[idea],tenant:{...tenant(brand,'light','en',[brand]),initialIdea:idea.id,initialView:view}})
}

test('workflow stages are based on the saved fields and preview-only stages never become live',()=>{
  assert.equal(ideaStage({...workflowIdea,score:undefined},'management'),'assigned')
  assert.equal(ideaStage(workflowIdea,'management'),'review')
  assert.equal(ideaStage({...workflowIdea,decision:'declined'},'employee'),'declined')
  assert.equal(ideaStage({...workflowIdea,decision:'declined'},'evaluator'),'evaluated')
  assert.equal(ideaStage({...workflowIdea,sampleStage:'improvement'},'management',false),'review')
  assert.equal(ideaStage({...workflowIdea,sampleStage:'improvement'},'management',true),'improvement')
})

test('management can review saved evaluation and submit only the supported decision fields',()=>{
  const html=detail(a,'management','queue',workflowIdea)
  assert.match(html,/Saved description is one field|PRIVATE_RECOMMENDATION/)
  assert.match(html,/AUTHORIZED_EVALUATOR/)
  assert.match(html,/name="decision"/)
  assert.match(html,/name="rationale"/)
  assert.match(html,/value="approved"/)
  assert.match(html,/value="declined"/)
  assert.doesNotMatch(html,/value="improvement"|name="innovation"/)
})

test('evaluator can enter a single assigned score and never sees management outcome or reason',()=>{
  const evaluator={...b,role:'evaluator'}
  const assigned=detail(evaluator,'evaluator','queue',{...workflowIdea,score:undefined,recommendation:undefined})
  assert.match(assigned,/name="score"/)
  assert.match(assigned,/name="recommendation"/)
  assert.doesNotMatch(assigned,/name="decision"|AUTHORIZED_EVALUATOR|DECISION_RATIONALE/)
  const done=detail(evaluator,'evaluator','reviewed',{...workflowIdea,decision:'declined'})
  assert.match(done,/PRIVATE_RECOMMENDATION/)
  assert.doesNotMatch(done,/DECISION_RATIONALE|Rejected|name="score"/)
})

test('employee can read rejected outcome and reason but not evaluation recommendation or identity',()=>{
  const html=detail(b,'employee','ideas',{...workflowIdea,decision:'declined'})
  assert.match(html,/Idea progress/)
  assert.match(html,/Rejected/)
  assert.match(html,/DECISION_RATIONALE/)
  assert.doesNotMatch(html,/PRIVATE_RECOMMENDATION|AUTHORIZED_EVALUATOR|name="decision"/)
})

test('live evaluation dashboard has filters but RICE/ICE comparison has sample-only controls',()=>{
  const live=workspaceMarkup(a,'management','evaluations',{ideas:[workflowIdea]})
  assert.match(live,/Search ideas|Evaluation status/)
  assert.match(live,/Submitted from/)
  assert.match(live,/Total completed evaluations/)
  assert.doesNotMatch(live,/Proposal A|Needs improvement · sample/)
  const sample=workspaceMarkup(a,'management','evaluations',{ideas:[workflowIdea],preview:true})
  assert.match(sample,/DEMO MODE — SAMPLE DATA/)
  assert.match(sample,/Proposal A/)
  assert.match(sample,/Needs improvement · sample/)
})

test('invitation preparation has a disabled send control and no connected history',()=>{
  const html=renderToStaticMarkup(createElement(InvitationPanel,{departments:[{id:'qa',name:'UI TEST Department'}],language:'en'}))
  assert.match(html,/UI TEST Department/)
  assert.match(html,/disabled=""[^>]*>Sending is unavailable/)
  assert.match(html,/Data unavailable/)
  assert.doesNotMatch(html,/Successfully sent/)
})

const deliveryIdeas=[
  {...workflowIdea,id:'approved',title:'Authorized approved initiative',decision:'approved',decidedAt:'2026-02-06T12:00:00Z'},
  {...workflowIdea,id:'complete',title:'Authorized completed initiative',decision:'approved',completed:true,cost:250,savings:1250},
  {...workflowIdea,id:'declined',title:'Declined fixture must not appear',decision:'declined'},
]

test('live delivery renders only approved ideas and the existing actual-results fields',()=>{
  const html=workspaceMarkup(a,'management','impact',{ideas:deliveryIdeas,tenant:{...tenant(a,'light','en',[a]),initialView:'impact',initialIdea:'approved'}})
  assert.match(html,/<details open=""><summary[^>]*><bdi>Authorized approved initiative/)
  assert.match(html,/Search initiatives|Completion status/)
  assert.match(html,/Authorized completed initiative/)
  assert.match(html,/Idea timeline/)
  assert.match(html,/1,000/)
  assert.equal([...html.matchAll(/name="(savings|cost)"/g)].length,2)
  assert.doesNotMatch(html,/Declined fixture must not appear|Create sample project|Task board|name="(?:title|due|owner)"/)
  const unavailable=workspaceMarkup(a,'management','impact',{ideas:deliveryIdeas,tenant:{...tenant(a,'light','en',[a]),initialView:'impact',initialIdea:'declined'}})
  assert.doesNotMatch(unavailable,/<details open|Declined fixture must not appear/)
})

test('staff delivery is read-only and management reporting uses recorded outcomes',()=>{
  const html=workspaceMarkup(b,'employee','impact',{ideas:deliveryIdeas})
  assert.match(html,/Authorized approved initiative/)
  assert.doesNotMatch(html,/name="(?:cost|savings)"|Create sample project/)
  const report=workspaceMarkup(a,'management','reports',{ideas:deliveryIdeas})
  assert.match(report,/Recorded net savings|Completion not recorded/)
  assert.match(report,/Completed records with both amounts/)
  assert.doesNotMatch(report,/name="(?:cost|savings)"|Task board/)
})

test('sample board displays a blocked project, a completed project and approved-only conversion candidates',()=>{
  const props={initiatives:[{id:'done',title:['أ','Completed sample'],completed:true},{id:'active',title:['ب','Active sample'],completed:false},{id:'candidate',title:['ج','Approved sample idea'],completed:false}],names:['Sample lead','Sample coordinator'],anchor:Date.UTC(2026,5,1),language:'en'}
  const manager=renderToStaticMarkup(createElement(ProjectPreview,{...props,manager:true,summary:false}))
  assert.match(manager,/Completed sample|Active sample/)
  for(const label of ['Create sample project','Add sample task','Task board','Overdue','Milestones','Timeline','Needs attention'])assert.ok(manager.includes(label),label)
  assert.match(manager,/option value="candidate"/)
  const employee=renderToStaticMarkup(createElement(ProjectPreview,{...props,manager:false,summary:false}))
  assert.match(employee,/Move task: Run the pilot/)
  assert.doesNotMatch(employee,/Move task: Review pilot results|Create sample project|Add sample task/)
  const summary=renderToStaticMarkup(createElement(ProjectPreview,{...props,manager:false,summary:true}))
  assert.match(summary,/Sample project report/)
  assert.doesNotMatch(summary,/Task board|Sample coordinator|Create sample project/)
})

const recorded=(id,cost,savings,fields={})=>({...workflowIdea,id,title:`Initiative ${id}`,decision:'approved',completed:true,departmentId:'a',cost,savings,...fields})
const financialRows=[
  recorded('positive',1000,1500),recorded('negative',200,150),recorded('zero cost',0,80),
  recorded('missing cost',null,50),recorded('missing savings',30,undefined),recorded('empty',null,null),
  recorded('break even',100,100),recorded('pending',500,900,{completed:false}),
]
test('financial calculations preserve zero, reject incomplete inputs, and weight ROI by eligible cost',()=>{
  assert.deepEqual(financial(financialRows[0]),{cost:1000,savings:1500,net:500,roi:50})
  assert.equal(financial(financialRows[1]).roi,-25)
  assert.deepEqual(financial(financialRows[2]),{cost:0,savings:80,net:80,roi:null})
  assert.equal(financial(financialRows[3]).net,null)
  assert.equal(financial(financialRows[4]).savings,null)
  assert.equal(financial(financialRows[6]).roi,0)
  assert.equal(financial(financialRows[7]).cost,null)
  assert.equal(rewardCandidate(financialRows[3]),false)
  const total=summarize(financialRows)
  assert.equal(total.cost,1330)
  assert.equal(total.savings,1880)
  assert.equal(total.net,530)
  assert.equal(total.roiCost,1300)
  assert.equal(total.roiSavings,1750)
  assert.equal(total.roi,450/1300*100)
  assert.equal(total.noAmounts,1)
  assert.equal(total.incomplete,3)
  assert.equal(summarize([]).roi,null)
  assert.equal(summarize([recorded('none',undefined,undefined)]).cost,null)
})
test('live reporting labels incomplete and zero-cost records without leaking sample metadata',()=>{
  const html=renderToStaticMarkup(createElement(Outcomes,{mode:'finance',language:'en',preview:false,ideas:financialRows,
    departments:[{id:'a',name:'Scope A'}],challenges:[],sample:{contributors:[{id:'1',name:'NO_SAMPLE_AUTHOR'}],records:{positive:{author:'1',completedAt:'2099-01-01'}}}}))
  for(const text of ['Implementation cost missing','Actual savings missing','No actual amounts recorded','zero cost','50%','-25%','Break-even','JOD','ROI inputs','not complete institution-wide statistics'])assert.ok(html.includes(text),text)
  assert.doesNotMatch(html,/NO_SAMPLE_AUTHOR|2099-01-01|PRIVATE_RECOMMENDATION|DECISION_RATIONALE/)
})
test('HR recognizes completed contributions without private notes, reward amounts, or analytics role expansion',()=>{
  const hr={...a,role:'hr-administrator'}
  const ideas=[recorded('ready',1000,1500),recorded('awarded',0,100,{rewardApproved:true,rewardApprovedAt:'2026-02-06T12:00:00Z'}),recorded('incomplete',null,50)]
  const review=workspaceMarkup(hr,'hr','reward',{ideas})
  assert.match(review,/Initiative ready|Approve reward/)
  assert.doesNotMatch(review,/Initiative incomplete|PRIVATE_RECOMMENDATION|DECISION_RATIONALE|Saved description/)
  const approved=workspaceMarkup(hr,'hr','paid',{ideas})
  assert.match(approved,/Initiative awarded|2026-02-06/)
  assert.doesNotMatch(approved,/Approve reward|Initiative ready/)
  const history=workspaceMarkup(b,'employee','history',{ideas:[ideas[1]]})
  assert.match(history,/Personal innovation history/)
  assert.doesNotMatch(history,/PRIVATE_RECOMMENDATION|Approve reward/)
  assert.equal(viewForRole('employee','finance'),'home')
  assert.equal(viewForRole('hr-administrator','department-performance'),'home')
  assert.equal(viewForRole('evaluator','reports'),'home')
})
