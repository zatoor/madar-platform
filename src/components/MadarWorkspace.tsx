'use client'

import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import type { Challenge, User } from '@/payload-types'
import { roleLabels, type MadarRole } from '@/lib/madar-roles'
import { MadarAssistant } from './MadarAssistant'
import { Icon } from './MadarVisuals'
import { inputClass, actionClass } from './MadarSignIn'
import { outline, panel, WorkspaceShell } from './MadarInstitutionUI'
import { ActivityList, BrandingPanel, formatDate, InvitationPanel, Notice, Overview, type Metric } from './MadarInstitutionPages'
import { IdeaWorkflow, type IdeaRow } from './MadarIdeaWorkflow'
import { ApprovedDelivery } from './MadarDelivery'
import { Outcomes, Recognition } from './MadarOutcomes'
import { financial, rewardCandidate, summarize, type SampleOutcomes } from './madar-outcomes'
import { InternalCommunication, NotificationCenter } from './MadarCommunications'
import { workspaceActivity, type Announcement, type CommunicationSample } from './madar-communications'
import { roleName, roleNavigation, ui, viewForRole, type Appearance, type MenuItem, type UiLanguage, type WorkspaceChoice, type WorkspaceRole } from './madar-workspace-model'

type Campaign=Pick<Challenge,'id'|'title'|'objective'|'department'|'deadline'|'closed'>&{budget?:number;departmentId?:string;open:boolean}
type Person=Pick<User,'id'|'name'|'department'|'email'|'role'>
const panels:Record<MadarRole,{title:string;desc:string;tabs:[string,string,string][]}> = {
  employee:{title:'مساحة الموظف',desc:'شارك في تحديات المؤسسة، قدّم حلولك، وتابع ما يحدث لأفكارك بعد الإرسال.',tabs:[
    ['ideas','أفكاري','bulb'],['idea','تقديم فكرة','plus'],['challenges','التحديات المفتوحة','target'],
    ['impact','متابعة التنفيذ','layers'],['reward','مكافآتي','trophy'],
  ]},
  evaluator:{title:'لوحة التقييم',desc:'راجع الأفكار دون كشف هوية أصحابها، وسجّل درجة الجدوى والأثر وتوصيتك للإدارة.',tabs:[
    ['queue','بانتظار التقييم','clock'],['reviewed','التقييمات والتوصيات','review'],
    ['priorities','ترتيب الأولويات','matrix'],['awaiting','بانتظار قرار الإدارة','layers'],
  ]},
  management:{title:'لوحة الإدارة',desc:'أطلق التحديات، اتخذ قرارات موثّقة، وتابع نتائج المبادرات المعتمدة.',tabs:[
    ['queue','القرارات المطلوبة','review'],['challenge','إطلاق تحدٍّ جديد','plus'],['challenges','إدارة التحديات','target'],
    ['priorities','ترتيب الأولويات','matrix'],['impact','التنفيذ والمتابعة','layers'],['finance','العائد والأثر','wallet'],['audit','سجل القرارات','clock'],
  ]},
  hr:{title:'لوحة الموارد البشرية',desc:'أضف حسابات الموظفين والمُقيّمين، وراجع أثر المبادرات واعتمادات المكافآت.',tabs:[
    ['people','الأعضاء والحسابات','people'],['account','إضافة حساب','plus'],['reward','أوامر المكافآت','trophy'],
    ['paid','المكافآت المعتمدة','check'],['audit','سجل القرارات','clock'],
  ]},
}
const metricIcons = {
  employee: ['bulb','target','check'], hr: ['people','clock','trophy'],
  management: ['target','review','wallet'], evaluator: ['clock','review','layers'],
}
const metricPages = {
  employee: ['ideas','challenges','impact'], hr: ['people','reward','paid'],
  management: ['challenges','queue','finance'], evaluator: ['queue','reviewed','awaiting'],
}
const secondary=outline
const card=`${panel} p-4 sm:p-5`
const PreviewMode=createContext(false)
const ScopeKey=createContext<string|undefined>(undefined)
const WorkspaceLanguage=createContext<UiLanguage>('ar')
const money=(num:number)=>`${new Intl.NumberFormat('ar-JO',{maximumFractionDigits:2}).format(num)} د.أ`
function Badge({children}:{children:ReactNode}) {return <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold text-accent">{children}</span>}
function SampleLabel(){
  const preview=useContext(PreviewMode), language=useContext(WorkspaceLanguage)
  return preview?<span className="text-xs font-bold text-muted">{ui(language,'بيانات افتراضية','Sample data')}</span>:null
}
function State({idea}:{idea:IdeaRow}) {
  const language=useContext(WorkspaceLanguage)
  const label=idea.completed?['مكتملة','Completed']:idea.decision==='approved'?['معتمدة','Approved']:idea.decision==='declined'?['غير معتمدة','Declined']:idea.score!=null?['بانتظار قرار الإدارة','Awaiting decision']:['بانتظار التقييم','Pending review']
  return <Badge>{ui(language,label[0],label[1])}</Badge>
}
function Workflow({idea}:{idea:IdeaRow}) {
  const language=useContext(WorkspaceLanguage)
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const declined=idea.decision==='declined'
  const eligible=rewardCandidate(idea)
  const stages=[t('التقديم','Submit'),t('التقييم','Review'),t('القرار','Decision'),t('التنفيذ','Delivery'),t('المكافأة','Reward')]
  const done=idea.rewardApproved?5:idea.completed?4:idea.decision?3:idea.score!=null?2:1
  const closed=declined||idea.rewardApproved||(idea.completed&&!eligible)
  const next=declined?t('أُغلق الطلب بقرار عدم الاعتماد.','Closed after a decision to decline.'):idea.rewardApproved?t('اعتمدت الموارد البشرية أمر المكافأة. لا يؤكد ذلك الصرف.','HR approved the reward. This does not confirm a payout.'):idea.completed&&!eligible?(financial(idea).net===null?t('اكتمل التنفيذ لكن النتائج المالية غير مكتملة.','Delivery completed; financial outcomes are incomplete.'):t('اكتمل التنفيذ دون صافي وفر موجب.','Delivery completed without positive net savings.')):eligible?t('الموارد البشرية · مراجعة أمر المكافأة','HR · Review reward'):idea.decision?t('الإدارة · توثيق نتائج التنفيذ','Management · Record delivery outcomes'):idea.score!=null?t('الإدارة · مراجعة التوصية واتخاذ القرار','Management · Review recommendation and decide'):t('المُقيّم · تقييم الجدوى والأثر','Evaluator · Assess feasibility and impact')
  return <div className="space-y-3 rounded-lg bg-canvas p-3">
    <ol aria-label={t('مراحل الفكرة','Idea stages')} className="grid grid-cols-5 gap-1.5">
      {stages.map((label,index)=>{
        const current=!closed&&index===done
        return <li key={label} aria-current={current?'step':undefined} className={`text-center text-xs wrap-anywhere ${current?'font-bold text-accent':'text-muted'}`}>
          <span className={`mb-2 block h-1 rounded-full ${declined&&index===2?'bg-warning':index<done?'bg-positive':current?'bg-accent':'bg-line'}`}/>{label}
        </li>
      })}
    </ol>
    <p className="text-sm leading-6"><b className="text-accent">{closed?t('النتيجة','Outcome'):t('الخطوة التالية','Next step')}: </b>{next}</p>
  </div>
}

const consequences:Record<string,string>={
  idea:'ستنتقل الفكرة إلى قائمة التقييم. تأكد من خلو النص من معلومات تكشف هويتك.',
  evaluate:'ستُحفظ الدرجة والتوصية ويُحال الطلب إلى الإدارة لاتخاذ القرار.',
  decide:'سيُسجّل القرار ومبرراته. تأكّد من اختيار القرار الصحيح.',
  complete:'ستُسجّل الوفورات والتكلفة الفعلية ويُغلق التنفيذ.',
  reward:'سيُعتمد أمر المكافأة دون تنفيذ دفعة مالية.',
  challenge:'سيظهر التحدي للموظفين لاستقبال الأفكار.',
  'close-challenge':'سيتوقف استقبال الأفكار لهذا التحدي.',
  account:'سيُنشأ الحساب بالدور المحدد. راجع البريد والصلاحيات.',
  'assign-evaluator':'ستنتقل الفكرة إلى قائمة عمل المُقيّم المحدد.',
  'membership-status':'يؤثر التغيير في صلاحيات هذا الحساب داخل المؤسسة الحالية فقط. قد يعيد التنشيط الأدوار التي ما زالت نشطة.',
  'role-grant-status':'يُطبّق التغيير على هذا الدور في المؤسسة الحالية عند الطلب التالي.',
  'department-assignment-status':'يُطبّق التغيير على هذا التعيين وصلاحيات القسم عند الطلب التالي.',
}
function Empty({children}:{children:ReactNode}){return <div className="rounded-xl border border-dashed border-line bg-canvas px-4 py-9 text-center text-sm leading-7 text-muted">{children}</div>}
function Field({label,children}:{label:string;children:ReactNode}){return <label className="block min-w-0 text-sm font-bold">{label}{children}</label>}
function Mutation({action,id,button,children,onSaved,onPreview,reviewContent,blocked=false}:{action:string;id?:string;button:string;children?:ReactNode;onSaved?:()=>void;onPreview?:()=>void;reviewContent?:(fields:FormData)=>ReactNode;blocked?:boolean}){
  const router=useRouter()
  const pathname=usePathname()
  const preview=useContext(PreviewMode)
  const scope=useContext(ScopeKey)
  const language=useContext(WorkspaceLanguage)
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const [review,setReview]=useState(false)
  const [snapshot,setSnapshot]=useState<FormData>()
  const confirmation=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const formRef=useRef<HTMLFormElement>(null)
  const submitRef=useRef<HTMLButtonElement>(null)
  const modal=action==='decide'
  const titleId=useId()
  useEffect(()=>{
    if(!review)return
    if(modal){if(dialog.current&&!dialog.current.open)dialog.current.showModal()}
    else confirmation.current?.focus()
  },[review,modal])
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[failed,setFailed]=useState(false)
  const [committed,setCommitted]=useState(false)
  function cancel(){dialog.current?.close();setReview(false);submitRef.current?.focus()}
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy||blocked||committed)return
    if(!review){
      const fields=new FormData(e.currentTarget)
      if((action==='decide'&&!String(fields.get('rationale')??'').trim())||(action==='evaluate'&&!String(fields.get('recommendation')??'').trim())){
        setFailed(true);setMessage(t('أدخل نصًا في الحقل المطلوب.','Enter text in the required field.'));return
      }
      if(reviewContent||modal)setSnapshot(fields)
      setMessage('');setReview(true);return
    }
    if(!modal)void commit(e.currentTarget,new FormData(e.currentTarget))
  }
  async function commit(form:HTMLFormElement,fields:FormData){
    if(busy||blocked||committed)return
    dialog.current?.close()
    setReview(false)
    if(preview){onPreview?.();setFailed(false);setMessage(t('معاينة فقط: لم تُحفظ أو تُرسل أي بيانات.','Preview only: nothing was saved or sent.'));return}
    setBusy(true);setMessage('')
    try {
      const res=await fetch('/workspace/change',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(fields),action,id,scope})})
      if(res.status===401){window.location.assign(pathname.startsWith('/institutions/')?window.location.href:'/login');return}
      const body=await res.json()
      if(!res.ok||body?.ok!==true){setFailed(true);setMessage(language==='en'?(res.status===403?'This action is not available for your role.':'Could not save. Check the fields and try again.'):body?.error??t('تعذّر الحفظ.','Could not save.'));return}
      if(action==='decide'||action==='evaluate'||action==='complete'||action==='reward')setCommitted(true)
      form.reset();setFailed(false);setMessage(t('تم الحفظ.','Saved.'));onSaved?.();router.refresh()
    }catch{setFailed(true);setMessage(t('تعذّر الاتصال بالخادم.','Could not reach the server.'))}
    finally{setBusy(false)}
  }
  return <form ref={formRef} method="post" className="space-y-3" onSubmit={submit} onChange={()=>{setReview(false);setMessage('')}}>
    <fieldset disabled={busy||committed} className="min-w-0 space-y-3">{children}</fieldset>
    {review&&!modal&&<div className="rounded-lg border border-accent/40 bg-panel p-3 text-sm leading-6" tabIndex={-1} ref={confirmation}>
      <b>{preview?t('معاينة الإجراء','Preview action'):t('مراجعة قبل الحفظ','Review before saving')} · {button}</b>
      <p className="text-muted">{preview&&onPreview?t('ينطبق هذا التغيير على العرض التجريبي الحالي فقط.','This change only updates the current sample view.'):language==='en'?'Confirm this change before submitting it to the workspace.':consequences[action]}</p>
      {snapshot&&reviewContent?.(snapshot)}
      {preview&&<p className="text-warning">{onPreview?t('لن تُرسل أي بيانات أو تُحفظ.','No data will be sent or persisted.'):t('محاكاة فقط، لن تتغيّر السجلات.','Preview only. Records will not change.')}</p>}
    </div>}
    <div className="flex flex-wrap gap-2">
      <button ref={submitRef} type="submit" className={actionClass} disabled={busy||blocked||committed}>{busy?t('جارٍ الحفظ…','Saving…'):review&&!modal?(preview?t('تأكيد المحاكاة','Confirm preview'):t('تأكيد الإجراء','Confirm action')):button}</button>
      {review&&!modal&&<button type="button" className={secondary} onClick={cancel}>{t('تراجع','Cancel')}</button>}
    </div>
    {modal&&review&&snapshot&&<dialog ref={dialog} aria-labelledby={titleId} onCancel={e=>{e.preventDefault();cancel()}} className="m-auto max-h-[85dvh] w-[min(92vw,34rem)] space-y-4 rounded-xl border border-line bg-panel p-5 text-ink backdrop:bg-black/50">
      <h3 id={titleId} className="text-lg font-bold">{t('تأكيد قرار الإدارة','Confirm management decision')}</h3>
      {reviewContent?.(snapshot)}
      <p className="text-sm text-muted">{preview?t('محاكاة فقط، لن تُرسل أو تُحفظ بيانات.','Preview only. Nothing will be sent or saved.'):t('سيُسجّل القرار عند تأكيده من الخادم.','The decision is recorded only after the server confirms it.')}</p>
      <div className="flex flex-wrap gap-2"><button type="button" autoFocus className={secondary} onClick={cancel}>{t('العودة للتعديل','Back to edit')}</button><button type="button" className={actionClass} onClick={()=>{if(formRef.current)void commit(formRef.current,snapshot)}}>{preview?t('تأكيد المحاكاة','Confirm preview'):t('تأكيد القرار','Confirm decision')}</button></div>
    </dialog>}
    {message&&<p role={failed?'alert':'status'} className={`text-sm ${failed?'text-warning':'text-positive'}`}>{message}</p>}
  </form>
}

const campaignState=(campaign:Campaign)=>campaign.open?'open':campaign.closed?'closed':'ended'

function ChallengeCatalog({items,manager,ideas,timezone,compose,initialId}:{items:Campaign[];manager:boolean;ideas:IdeaRow[];timezone:string;compose:(id:string)=>void;initialId?:string}) {
  const language=useContext(WorkspaceLanguage)
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const owner=(c:Campaign)=>c.department??(c.departmentId?t('اسم القسم غير متاح','Department name unavailable'):t('المؤسسة','Institution'))
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('all')
  const [detail,setDetail]=useState(initialId)
  const heading=useRef<HTMLHeadingElement>(null)
  const listRef=useRef<HTMLDivElement>(null)
  const returnTo=useRef<string>(null)
  const listId=useId()
  useEffect(()=>{
    if(detail)heading.current?.focus()
    else if(returnTo.current){
      (document.getElementById(`${listId}-${returnTo.current}`)??listRef.current)?.focus()
      returnTo.current=null
    }
  },[detail,listId])
  const states={open:t('مفتوح','Open'),closed:t('مغلق','Closed'),ended:t('منتهٍ','Ended')}
  const current=items.find(c=>c.id===detail)
  const visible=items.filter(c=>(status==='all'||campaignState(c)===status)&&`${c.title} ${c.objective} ${owner(c)}`.toLowerCase().includes(query.trim().toLowerCase()))
  const date=(c:Campaign)=>formatDate(c.deadline,language,timezone)

  if(detail)return <div className="space-y-4">
    <button type="button" className={secondary} onClick={()=>{returnTo.current=detail;setDetail(undefined)}}>{t('العودة إلى التحديات','Back to challenges')}</button>
    {current?<article className="space-y-5 rounded-xl border border-line bg-canvas p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2"><h2 ref={heading} tabIndex={-1} className="text-2xl font-bold wrap-anywhere" dir="auto">{current.title}</h2><Badge>{states[campaignState(current)]}</Badge><SampleLabel/></div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {[[t('القسم المسؤول','Owning department'),owner(current)],[t('الموعد النهائي بتوقيت UTC','Deadline (UTC)'),date(current)],...(manager&&current.budget!=null?[[t('الميزانية','Budget'),new Intl.NumberFormat(language,{style:'currency',currency:'JOD'}).format(current.budget)]]:[])].map(([label,value])=>
          <div key={label} className="rounded-lg border border-line bg-panel p-3 text-sm"><dt className="text-muted">{label}</dt><dd className="font-bold wrap-anywhere"><bdi>{value}</bdi></dd></div>)}
      </dl>
      <div><h3 className="font-bold">{t('هدف التحدي','Challenge objective')}</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{current.objective}</p></div>
      {manager?<div className="space-y-4 border-t border-line pt-4">
        <div><h3 className="font-bold">{t('الأفكار المرتبطة','Linked ideas')}</h3><p className="text-sm text-muted">{t('من السجلات المعروضة في نطاقك فقط؛ هذه ليست إحصائية كاملة.','From the records shown in this scope, not a complete total.')}</p>
          {ideas.some(i=>i.challengeId===current.id)?<ul className="mt-2 list-inside list-disc space-y-1 text-sm">{ideas.filter(i=>i.challengeId===current.id).map(i=><li key={i.id} className="wrap-anywhere"><bdi>{i.title}</bdi></li>)}</ul>:<p className="mt-2 text-sm text-muted">{t('لا توجد أفكار مرتبطة في النتائج المعروضة.','No linked ideas in the displayed results.')}</p>}
        </div>
        {!current.closed&&<Mutation action="close-challenge" id={current.id} button={t('إغلاق التحدي','Close challenge')}/>}
        <Notice title={t('إجراءات غير متاحة','Unavailable actions')}>{t('لا يمكن تعديل التحدي أو إعادة فتحه أو حذفه من هذه المساحة.','Editing, reopening, and deleting a challenge are not available in this workspace.')}</Notice>
      </div>:current.open&&<button type="button" className={actionClass} onClick={()=>compose(current.id)}>{t('قدّم فكرة للتحدي','Submit an idea to this challenge')}</button>}
    </article>:<Empty>{t('هذا التحدي لم يعد متاحًا في هذه القائمة.','This challenge is no longer available in this list.')}</Empty>}
  </div>

  return <div ref={listRef} tabIndex={-1} className="space-y-4">
    <p className="text-sm leading-7 text-muted">{manager?t('راجع التحديات المتاحة لصلاحياتك. الأعداد تخص السجلات المعروضة فقط.','Review the challenges available to your role. Counts reflect the displayed records only.'):t('تصفّح التحديات التي تستقبل الأفكار في مؤسستك.','Find challenges accepting ideas in your institution.')}</p>
    {manager&&<dl className="grid grid-cols-3 gap-2">{Object.entries(states).map(([key,label])=><div key={key} className="rounded-lg border border-line bg-canvas p-3"><dt className="text-sm text-muted">{label}</dt><dd className="text-xl font-bold tabular-nums">{items.filter(c=>campaignState(c)===key).length}</dd></div>)}</dl>}
    <div className={`grid gap-3 ${manager?'sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]':''}`}>
      <Field label={t('بحث في التحديات','Search challenges')}><input type="search" className={inputClass} value={query} onChange={e=>setQuery(e.target.value)}/></Field>
      {manager&&<Field label={t('حالة التحدي','Challenge status')}><select className={inputClass} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">{t('جميع الحالات','All statuses')}</option>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field>}
    </div>
    <p role="status" className="text-sm text-muted">{t('النتائج المعروضة:','Results shown:')} <bdi>{visible.length}</bdi></p>
    {visible.length?<div className="grid gap-3 xl:grid-cols-2">{visible.map(c=><article key={c.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg font-bold wrap-anywhere" dir="auto">{c.title}</h2><Badge>{states[campaignState(c)]}</Badge><SampleLabel/></div>
      <p className="line-clamp-2 text-sm leading-7 text-muted wrap-anywhere" dir="auto">{c.objective}</p>
      <p className="mt-auto text-sm text-muted"><bdi>{owner(c)}</bdi> · <time dateTime={c.deadline}>{date(c)}</time></p>
      <button type="button" className={`${secondary} self-start`} id={`${listId}-${c.id}`} onClick={()=>setDetail(c.id)}>{t('عرض التفاصيل','View details')}<span className="sr-only"> · {c.title}</span></button>
    </article>)}</div>:<Empty>{items.length?t('لا توجد نتائج مطابقة.','No matching challenges.'):t('لا توجد تحديات متاحة في هذا النطاق حاليًا.','No challenges are available in this scope.')}</Empty>}
  </div>
}

export type IdentityEntry={
  id:string;name:string;email?:string|null;accountStatus?:string|null;locked:boolean;
  records:{id:string;label:string;status:string;restorable:boolean;history?:{status:string;at:string}[];action:'membership-status'|'role-grant-status'|'department-assignment-status'}[]
}
type TenantView={
  key:string;choices:WorkspaceChoice[];brand:WorkspaceChoice;language:UiLanguage;role:WorkspaceRole;
  departments:{id:string;name:string}[];allowUnowned:boolean;evaluators:{id:string;name:string}[];identity?:IdentityEntry[];
  profileEmail?:string|null;appearance:Appearance;timezone?:string|null;defaultLanguage?:string|null;englishEnabled:boolean;aiOptIn:boolean;initialView?:string;initialIdea?:string;
}

export function SignOut({full=false,language='ar'}:{full?:boolean;language?:UiLanguage}) {
  const pathname=usePathname()
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  async function logout(){
    setBusy(true);setError('')
    try {
      const response=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})})
      if(!response.ok)throw new Error()
      window.location.assign(pathname.startsWith('/institutions/')?window.location.href:'/login')
    } catch {setError(ui(language,'تعذّر تسجيل الخروج. حاول مرة أخرى.','Could not sign out. Try again.'));setBusy(false)}
  }
  return <><button onClick={logout} disabled={busy} className={`${secondary} ${full?'w-full':''}`}>{busy?ui(language,'جارٍ الخروج…','Signing out…'):ui(language,'تسجيل الخروج','Sign out')}</button>{error&&<p role="alert" className="mt-2 text-sm text-warning">{error}</p>}</>
}

function IdentityDirectory({entries,language,timezone}:{entries:IdentityEntry[];language:UiLanguage;timezone?:string|null}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const [status,setStatus]=useState('all')
  const [search,setSearch]=useState('')
  const states:Record<string,string>={active:t('نشط','Active'),inactive:t('غير نشط','Inactive'),pending:t('قيد الانتظار','Pending'),suspended:t('الحساب موقوف','Account suspended')}
  const members=entries.filter(entry=>(status==='all'||(status==='suspended'?entry.accountStatus==='suspended':entry.records.find(row=>row.action==='membership-status')?.status===status))&&`${entry.name} ${entry.email??''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-[1fr_190px]"><Field label={t('بحث بالاسم أو البريد','Search name or email')}><input type="search" className={inputClass} value={search} onChange={e=>setSearch(e.target.value)}/></Field><Field label={t('تصفية الحالة','Filter status')}><select className={inputClass} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">{t('جميع الحالات','All statuses')}</option>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field></div>
    <p className="text-sm leading-7 text-muted">{t('العضويات والأدوار والتعيينات المتاحة في المؤسسة الحالية. راجع السجل داخل ملف كل موظف.','Memberships, roles and assignments in the current institution. Expand a profile to see its history.')}</p>
    {!members.length&&<Empty>{t('لا توجد عضويات مطابقة.','No matching memberships.')}</Empty>}
    {members.map(entry=><details key={entry.id} className="rounded-lg border border-line px-3">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold"><bdi>{entry.name}</bdi> · {states[entry.accountStatus==='suspended'?'suspended':entry.records[0]?.status]??'—'}</summary>
      <div className="space-y-3 pb-3">
        {entry.email&&<p className="text-sm text-muted wrap-anywhere"><bdi>{entry.email}</bdi></p>}
        {entry.locked&&<p className="text-sm text-muted">{t('هذا الحساب محمي من التغييرات في هذه المساحة.','This account is protected from changes in this workspace.')}</p>}
        {entry.records.map(record=><div key={`${record.action}/${record.id}`} className="space-y-2 rounded-lg border border-line p-3">
          <p className="text-sm font-bold">{record.label} · {states[record.status]}</p>
          {!!record.history?.length&&<details><summary className="min-h-11 cursor-pointer py-3 text-sm text-accent">{t('سجل الحالة','Status history')}</summary><ol className="space-y-1 text-sm text-muted">{record.history.map((event,i)=><li key={`${event.at}/${i}`}><bdi>{formatDate(event.at,language,timezone??'UTC')}</bdi> · {states[event.status]??event.status}</li>)}</ol></details>}
          {!entry.locked&&(record.status==='active'||(record.restorable&&record.status==='inactive'&&entry.accountStatus!=='suspended'))&&
            <Mutation key={record.status} id={record.id} action={record.action} button={record.status==='active'?t('إيقاف','Deactivate'):t('إعادة تفعيل','Restore')}>
              <input type="hidden" name="status" value={record.status==='active'?'inactive':'active'}/>
            </Mutation>}
        </div>)}
      </div>
    </details>)}
  </div>
}
export default function Workspace({name,role,ideas:records,challenges,people,preview=false,aiConfigured=false,tenant,previewControls,previewDelivery,sampleOutcomes,sampleCommunication,onLanguageChange,onAppearanceChange}:{aiConfigured?:boolean;name:string;role:MadarRole;ideas:IdeaRow[];challenges:Campaign[];people:Person[];preview?:boolean;tenant?:TenantView;previewControls?:ReactNode;previewDelivery?:(summary:boolean)=>ReactNode;sampleOutcomes?:SampleOutcomes;sampleCommunication?:CommunicationSample;onLanguageChange?:()=>void;onAppearanceChange?:(value:Appearance)=>void}){
  const model=tenant&&role==='hr'?{...panels.hr,desc:'راجع دليل المؤسسة والمبادرات المؤهلة لاعتماد المكافآت.'}:panels[role]
  const language=tenant?.language??'ar'
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const workspaceRole=tenant?.role
  const sample=preview&&tenant?sampleCommunication:undefined
  const [page,setPage]=useState(()=>workspaceRole?viewForRole(workspaceRole,tenant?.initialView):'home')
  const [initialIdea,setInitialIdea]=useState(tenant?.initialIdea)
  const [workflowRevision,setWorkflowRevision]=useState(0)
  const [selectedChallenge,setSelectedChallenge]=useState('')
  const [draft,setDraft]=useState('')
  const [query,setQuery]=useState('')
  const [saved,setSaved]=useState('')
  const [sampleApprovals,setSampleApprovals]=useState<Record<string,string>>({})
  const [readItems,setReadItems]=useState<Set<string>>(()=>new Set())
  const [preferences,setPreferences]=useState<Record<string,boolean>>({})
  const [announcements,setAnnouncements]=useState<Announcement[]>([])
  const [now,setNow]=useState<number>()
  const ideas=preview&&role==='hr'?records.map(row=>sampleApprovals[row.id]?{...row,rewardApproved:true,rewardApprovedAt:sampleApprovals[row.id]}:row):records
  const pageHeading=useRef<HTMLHeadingElement>(null)
  const manager=role==='management'
  useEffect(()=>{
    if(!workspaceRole||preview)return
    const onPop=()=>{
      const search=new URLSearchParams(window.location.search)
      setPage(viewForRole(workspaceRole,search.get('view')))
      setInitialIdea(search.get('record')??undefined)
      setQuery('');setSelectedChallenge('');setDraft('');setSaved('')
    }
    window.addEventListener('popstate',onPop)
    return ()=>window.removeEventListener('popstate',onPop)
  },[workspaceRole,preview])
  const home=page==='home'
  const tab=home?model.tabs[0][0]:page
  useEffect(()=>{if(tab==='notifications')setNow(Date.now())},[tab])
  const form=['idea','account','challenge'].includes(tab)?tab:''
  const menu:MenuItem[]=tenant?roleNavigation[tenant.role]:[['home','نظرة عامة','dashboard','Overview'],...model.tabs.map(([id,label,icon]):MenuItem=>[id,label,icon,label]),['assistant','مساعد مَدار','spark','Assistant'],['reports','التقارير والتحليلات','report','Reports']]
  const open=challenges.filter(c=>c.open), pending=ideas.filter(i=>i.score==null&&!i.decision), reviewed=ideas.filter(i=>i.score!=null), decisions=reviewed.filter(i=>role==='evaluator'?i.awaitingManagement===true:!i.decision), approved=ideas.filter(i=>i.decision==='approved'), finished=approved.filter(i=>i.completed), rewards=finished.filter(i=>i.rewardApproved||rewardCandidate(i))
  const recordedSavings=manager?summarize(ideas).savings:null
  const menuItem=menu.find(([id])=>id===tab)
  const title=menuItem?t(menuItem[1],menuItem[3]):tab==='challenge'?t('إطلاق تحدٍّ','Launch a challenge'):model.title
  const scopedActivity=tenant&&(sample||tab==='notifications')?workspaceActivity({role:tenant.role,ideas,challenges,identity:tenant.identity,now:sample?.anchor??now,sample}):[]
  const authoredActivity=sample?announcements.map(a=>({id:`activity:${a.id}`,category:'administration' as const,label:['نُشر إعلان في المعاينة','Announcement published in preview'] as const,subject:a.title,date:a.date,view:'communications',record:a.id})):[]
  const activity=[...authoredActivity,...scopedActivity]
  const unread=sample?new Set([...authoredActivity,...scopedActivity.slice(0,3)].filter(item=>!readItems.has(item.id)).map(item=>item.id)):undefined
  const demoAnnouncements:Announcement[]=sample?[
    {id:'preview-institution-announcement',title:t('أسبوع الابتكار: جلسة مفتوحة','Innovation week: open session'),body:t('انضم إلى جلسة تعريفية عن مسار الأفكار وكيفية تسجيل نتائج التجارب. هذا إعلان افتراضي.','Join an introduction to the idea workflow and recording pilot results. This is a sample announcement.'),author:t('فريق الابتكار · مثال','Innovation team · sample'),date:new Date(sample.anchor-7_200_000).toISOString(),important:true},
    {id:'preview-department-announcement',title:t('تحديث من القسم: مراجعة التجارب','Department update: pilot review'),body:t('يرجى تجهيز ملخص موجز لما تعلّمه الفريق من آخر تجربة.','Please prepare a brief summary of what the team learned from its latest pilot.'),author:t('منسق القسم · مثال','Department coordinator · sample'),department:sample.department,date:new Date(sample.anchor-86_400_000).toISOString()},
    ...announcements,
  ]:[]
  const stats=role==='employee'?[[ideas.length,'أفكاري'],[open.length,'تحديات مفتوحة'],[approved.length,'أفكار معتمدة']]:role==='evaluator'?[[pending.length,'بانتظار التقييم'],[reviewed.length,'مقيّمة'],[decisions.length,'بانتظار القرار']]:role==='hr'?[[people.length,'حسابات معروضة'],[rewards.filter(i=>!i.rewardApproved).length,'أوامر بانتظار الاعتماد'],[rewards.filter(i=>i.rewardApproved).length,'أوامر معتمدة']]:[[open.length,'تحديات مفتوحة'],[decisions.length,'قرارات مطلوبة'],[recordedSavings!==null?money(recordedSavings):'—','وفورات مسجّلة']]
  function choose(next:string,record?:string){
    if(workspaceRole){
      next=viewForRole(workspaceRole,next)
      if(!preview){
        const url=new URL(window.location.href)
        if(next==='home')url.searchParams.delete('view');else url.searchParams.set('view',next)
        if(record)url.searchParams.set('record',record);else url.searchParams.delete('record')
        if(url.href!==window.location.href)window.history.pushState(null,'',url)
      }
    }
    setQuery('')
    setInitialIdea(record)
    if(next===page)setWorkflowRevision(i=>i+1)
    setPage(next)
    setSelectedChallenge('')
    setDraft('')
    setSaved('')
    window.scrollTo(0,0)
    if(next!=='home')requestAnimationFrame(()=>pageHeading.current?.focus({preventScroll:true}))
  }
  function compose(challenge='',text=''){choose('idea');setSelectedChallenge(challenge);setDraft(text)}
  const queues:Record<string,IdeaRow[]>={
    ideas, queue:role==='evaluator'?pending:decisions, reviewed, awaiting:decisions,
    priorities:[...reviewed].sort((a,b)=>(b.score??0)-(a.score??0)), assign:pending,
    impact:approved, finance:finished, paid:rewards.filter(i=>i.rewardApproved),
    reward:role==='hr'?rewards.filter(i=>!i.rewardApproved):rewards,
  }
  const term=query.trim().toLowerCase()
  const matches=(...values:(string|null|undefined)[])=>values.join(' ').toLowerCase().includes(term)
  const ideaWorkflow=!!tenant&&role!=='hr'&&['ideas','evaluations','assign','queue','reviewed','awaiting'].includes(tab)
  const delivery=tab==='impact'&&!!tenant
  const analytics=tenant&&(manager&&(tab==='reports'||tab==='finance'||tab==='department-performance')?tab:role==='employee'&&tab==='history'?'history':role==='hr'&&tab==='reports'?'hr':undefined)
  const recognition=!!tenant&&(tab==='reward'||tab==='paid')
  const list=ideaWorkflow||delivery||analytics||recognition?undefined:queues[tab]?.filter(i=>matches(i.title,i.description))
  function completion(i:IdeaRow){
    return <div className="space-y-3 rounded-lg border border-line bg-panel p-3">
      <h3 className="font-bold">{t('تسجيل اكتمال التنفيذ','Record completion')}</h3>
      <p className="text-sm text-muted">{t('أدخل النتائج الفعلية بعد انتهاء التنفيذ. لا يمكن تعديلها هنا بعد الحفظ.','Enter actual results after delivery ends. This workspace cannot edit the result after saving.')}</p>
      <Mutation action="complete" id={i.id} button={t('حفظ النتيجة الفعلية','Save actual results')} onSaved={()=>setSaved(t('تم تسجيل اكتمال التنفيذ والنتائج الفعلية.','Delivery completion and actual results recorded.'))} reviewContent={fields=><p className="mt-2 text-sm">{t('الوفورات','Savings')}: <bdi>{String(fields.get('savings'))} JOD</bdi> · {t('التكلفة','Cost')}: <bdi>{String(fields.get('cost'))} JOD</bdi></p>}>
        <div className="grid gap-3 sm:grid-cols-2"><Field label={t('الوفورات الفعلية (د.أ)','Actual savings (JOD)')}><input name="savings" type="number" min={0} max={1000000000} step=".01" required className={inputClass}/></Field><Field label={t('تكلفة التنفيذ (د.أ)','Delivery cost (JOD)')}><input name="cost" type="number" min={0} max={1000000000} step=".01" required className={inputClass}/></Field></div>
      </Mutation>
    </div>
  }
  function evaluationActions(idea:IdeaRow){
    if(role==='evaluator'&&idea.score==null)return <section className={`${card} space-y-3`}>
      <h3 className="font-bold">{t('تقييم المقترح','Evaluate proposal')}</h3>
      <p className="text-sm text-muted">{t('توصية واحدة للإدارة؛ لا توجد مسودة محفوظة أو ملاحظات خاصة منفصلة.','One recommendation is sent to management. No separate private notes or saved draft are available.')}</p>
      <Mutation action="evaluate" id={idea.id} button={t('مراجعة التقييم','Review evaluation')} onSaved={()=>setSaved(t('تم إرسال التقييم.','Evaluation submitted.'))} reviewContent={fields=><div className="mt-2 space-y-1"><b dir="ltr">{String(fields.get('score'))} / 100</b><p className="whitespace-pre-wrap wrap-anywhere" dir="auto">{String(fields.get('recommendation'))}</p></div>}>
        <Field label={t('درجة الأثر والجدوى (٠–١٠٠)','Impact and feasibility score (0–100)')}><input name="score" type="number" required min={0} max={100} step={1} className={inputClass}/></Field>
        <Field label={t('التوصية وملاحظات التقييم','Recommendation and assessment comments')}><textarea name="recommendation" required maxLength={1500} rows={4} className={inputClass} dir="auto"/></Field>
      </Mutation>
    </section>
    if(!manager)return null
    if(idea.score==null&&!idea.decision)return <section className={`${card} space-y-3`}><h3 className="font-bold">{t('إسناد التقييم','Assign evaluation')}</h3>
      {tenant?.evaluators.length?<Mutation key={idea.assignedEvaluator??'unassigned'} action="assign-evaluator" id={idea.id} button={t('إسناد التقييم','Assign evaluator')} onSaved={()=>setSaved(t('تم إسناد التقييم.','Evaluator assigned.'))}>
        <Field label={t('المُقيّم','Evaluator')}><select name="evaluator" className={inputClass} required defaultValue={tenant.evaluators.some(p=>p.id===idea.assignedEvaluator)?idea.assignedEvaluator:''}><option value="">{t('اختر مُقيّمًا','Choose an evaluator')}</option>{tenant.evaluators.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      </Mutation>:<p className="text-sm text-muted">{t('لا توجد أسماء مُقيّمين متاحة في هذا النطاق.','No evaluator options were returned for this scope.')}</p>}
    </section>
    if(idea.score==null||idea.decision||preview&&idea.sampleStage==='improvement')return null
    return <section className={`${card} space-y-3`}><h3 className="font-bold">{t('قرار الإدارة','Management decision')}</h3>
      <Mutation action="decide" id={idea.id} button={t('مراجعة القرار','Review decision')} onSaved={()=>setSaved(t('تم تسجيل القرار.','Decision recorded.'))} reviewContent={fields=><div className="space-y-2 rounded-lg bg-canvas p-3 text-sm">
        <p className="font-bold" dir="auto">{idea.title}</p><p className="font-bold">{fields.get('decision')==='approved'?t('اعتماد','Accept'):t('رفض','Reject')}</p><p className="whitespace-pre-wrap wrap-anywhere" dir="auto">{String(fields.get('rationale'))}</p>
      </div>}>
        <Field label={t('القرار','Decision')}><select name="decision" required defaultValue="" className={inputClass}><option disabled value="">{t('اختر القرار','Choose a decision')}</option><option value="approved">{t('اعتماد','Accept')}</option><option value="declined">{t('رفض','Reject')}</option></select></Field>
        <Field label={t('مبررات القرار (مطلوبة)','Decision reason (required)')}><textarea name="rationale" required maxLength={1500} rows={4} className={inputClass} dir="auto"/></Field>
        <p className="text-sm text-muted">{t('مبررات القرار متاحة لصاحب الفكرة. إعادة الفكرة للتحسين غير متاحة.','The submitter can see the decision reason. Returning an idea for improvement is unavailable.')}</p>
      </Mutation>
    </section>
  }
  const members=people.filter(p=>matches(p.name,p.department,p.email,roleLabels[p.role]))
  const unavailableChallenge=!!selectedChallenge&&!open.some(c=>c.id===selectedChallenge)
  const report:[string,number][] = role==='hr' ? [
    [t('حسابات في الدليل','Directory accounts'),people.length],[t('أفكار مكتملة','Completed ideas'),finished.length],
    [t('مكافآت قيد المراجعة','Rewards to review'),queues.reward.length],[t('مكافآت معتمدة','Approved rewards'),queues.paid.length],
  ] : [[t('بانتظار التقييم','Pending review'),pending.length],[t('بانتظار القرار','Awaiting decision'),decisions.length],[t('غير معتمدة','Declined'),ideas.filter(i=>i.decision==='declined').length],[t('معتمدة دون تسجيل الاكتمال','Approved, completion not recorded'),approved.length-finished.length],[t('مكتملة','Completed'),finished.length]]
  const events=ideas.flatMap(i=>[
    [i.reviewedAt,t('تم حفظ التقييم','Evaluation submitted')],
    [i.decidedAt,t('تم توثيق القرار','Decision recorded')],
    [i.rewardApprovedAt,t('تم اعتماد المكافأة','Reward approved')],
  ].flatMap(([date,label])=>date?[{id:`${i.id}-${label}`,date,label:label!,title:i.title}]:[])).sort((a,b)=>b.date.localeCompare(a.date))
  const metric=(ar:string,en:string,value:Metric['value'],icon:string,view:string):Metric=>({label:t(ar,en),value,icon,view})
  const metrics=role==='employee'?[metric('أفكاري','My ideas',ideas.length,'bulb','ideas'),metric('التحديات المفتوحة','Open challenges',open.length,'target','challenges'),metric('أفكار معتمدة','Approved ideas',approved.length,'check','impact'),metric('مكافآت معتمدة','Approved rewards',queues.paid.length,'trophy','reward')]
    :role==='evaluator'?[metric('التقييمات المسندة','Assigned ideas',ideas.length,'people','queue'),metric('بانتظار التقييم','Pending review',pending.length,'clock','queue'),metric('تقييمات مقدّمة','Submitted',reviewed.length,'review','reviewed'),metric('بانتظار القرار','Awaiting decision',decisions.length,'layers','awaiting')]
    :role==='hr'?[metric('حسابات في الدليل','Directory accounts',people.length,'people','people'),metric('أفكار مكتملة','Completed ideas',finished.length,'check','reward'),metric('مكافآت قيد المراجعة','Rewards to review',queues.reward.length,'clock','reward'),metric('مكافآت معتمدة','Approved rewards',queues.paid.length,'trophy','paid')]
    :[tenant?.identity?metric('عضويات معروضة','Memberships shown',tenant.identity.length,'people','identity'):metric('الأقسام المصرّح بها','Authorized departments',tenant?.departments.length??0,'layers','departments'),metric('التحديات النشطة','Active challenges',open.length,'target','challenges'),metric('الأفكار المقدّمة','Ideas submitted',ideas.length,'bulb','ideas'),metric('الأفكار المقيّمة','Evaluated ideas',reviewed.length,'review','queue')]
  const stages:[string,number][]=role==='evaluator'
    ?[[t('بانتظار التقييم','Pending review'),pending.length],[t('بانتظار القرار','Awaiting decision'),decisions.length],[t('اكتمل التقييم','Evaluation completed'),reviewed.length-decisions.length]]
    :[[t('بانتظار التقييم','Pending review'),pending.length],[t('بانتظار القرار','Awaiting decision'),decisions.length],[t('معتمدة دون تسجيل الاكتمال','Approved, completion not recorded'),approved.length-finished.length],[t('مكتملة','Completed'),finished.length],[t('غير معتمدة','Declined'),ideas.filter(i=>i.decision==='declined').length]]
  return <WorkspaceLanguage.Provider value={language}><PreviewMode.Provider value={preview}><ScopeKey.Provider value={tenant?.key}>
    <WorkspaceShell brand={tenant?.brand} choices={preview?undefined:tenant?.choices} language={language} appearance={tenant?.appearance??'light'} name={name} profile={tenant?roleName(tenant.role,language):undefined} menu={menu} page={page} choose={choose} onLanguageChange={onLanguageChange} onAppearanceChange={onAppearanceChange} unreadCount={unread?.size} demoLabel={preview?t('وضع تجريبي — بيانات افتراضية','DEMO MODE — SAMPLE DATA'):undefined} signOut={preview?<a href={language==='en'?'/login?lang=en':'/login'} className={`${secondary} w-full`}>{t('مغادرة المعاينة','Exit preview')}</a>:<SignOut full language={language}/>}>
      {preview&&<div className="space-y-3 rounded-xl border border-accent/40 bg-soft p-4 madar-night:border-line madar-night:bg-chrome"><h2 className="font-bold text-accent madar-night:text-info">{t('وضع المعاينة','Preview Mode')}</h2><p className="text-sm leading-6">{t('مؤسسات وسجلات افتراضية. لا تُرسل أو تُحفظ أي بيانات؛ لا تُدخل معلومات حقيقية.','Sample institutions and records. Nothing is sent or saved; do not enter real information.')}</p>{previewControls}</div>}
      {saved&&<p role="status" className="rounded-lg border border-line bg-panel p-3 text-sm font-semibold text-positive">{saved}</p>}
      {home&&tenant&&<Overview brand={tenant.brand} role={tenant.role} language={language} name={name} metrics={metrics} stages={stages} events={events} timezone={tenant.timezone} choose={choose}/>}
      {home&&!tenant&&<>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div><h1 className="text-2xl font-bold sm:text-[28px]">{model.title}</h1>
            <p className="mt-1 text-sm leading-6 text-muted">{model.desc}</p>
          </div>
          <button type="button" className={`${secondary} gap-2`} onClick={()=>choose('reports')}><Icon name="report" size={17}/>عرض التقرير</button>
        </header>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {stats.map(([value,label],i)=><button type="button" key={label} onClick={()=>choose(metricPages[role][i])} className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-panel p-2.5 text-start transition-colors hover:border-accent hover:bg-soft/50 sm:p-5">
            <span className="flex w-full items-center justify-between text-accent"><Icon name={metricIcons[role][i]} size={21}/><Icon name="arrow" size={16} className="text-muted"/></span>
            <span className="mt-1 text-lg font-bold tabular-nums wrap-anywhere sm:text-2xl"><bdi>{value}</bdi></span>
            <span className="text-xs font-medium text-muted sm:text-sm">{label}</span>
          </button>)}
        </div>
      </>}
      {(tab==='assistant'||!tenant)&&<MadarAssistant key={`assist-${page}`} role={role} tab={tab} preview={preview} aiConfigured={aiConfigured}
        docs={[...ideas.map(({title,description})=>({title,description})),...challenges.map(c=>({title:c.title,description:c.objective}))]}
        summary={stats.map(([value,label])=>`${label}: ${value}`).join(' · ')} compose={text=>compose('',text)} scope={tenant?.key}/>}
      {(!home||!tenant)&&(tab!=='assistant'||role==='employee')&&<section className={card} key={page}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 ref={pageHeading} tabIndex={-1} className="me-auto text-xl font-bold">{tab==='assistant'?t('بناء مسودة الفكرة','Draft an idea'):title}</h1>
          {(list||tab==='people')&&<label className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-sm text-muted focus-within:border-accent focus-within:ring-2 focus-within:ring-accent sm:w-56">
            <Icon name="search" size={17}/><input aria-label={`${t('بحث في','Search in')} ${title}`} type="search" placeholder={t('بحث في القائمة','Search list')} value={query} onChange={e=>setQuery(e.target.value)} className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-muted"/>
          </label>}
          {tab==='ideas'&&role==='employee'&&<button className={actionClass} onClick={()=>compose()}><Icon name="plus" size={17}/>{t('تقديم فكرة','Submit an idea')}</button>}
          {tab==='people'&&!tenant&&<button className={actionClass} onClick={()=>choose('account')}><Icon name="plus" size={17}/>إضافة حساب</button>}
          {tab==='challenges'&&role==='management'&&<button className={actionClass} onClick={()=>choose('challenge')}><Icon name="plus" size={17}/>{t('إطلاق تحدٍّ','Launch a challenge')}</button>}
          {form&&<button className={secondary} onClick={()=>choose(form==='account'?'people':form==='idea'?'ideas':'challenges')}>{t('إغلاق النموذج','Close form')}</button>}
          {tab==='reports'&&<button className={`${secondary} print:hidden`} onClick={()=>window.print()}>{t('طباعة التقرير','Print report')}</button>}
        </div>
        {tab==='assistant'&&<form className="space-y-5" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);compose('',Array.from(data,([label,value])=>`${label}: ${value}`).join('\n'))}}>
          <p className="text-sm text-muted">أجب عن الأسئلة الثلاثة لترتيب فكرتك في مسودة يمكنك تعديلها قبل الإرسال.</p>
          {['ما المشكلة؟','ما الحل المقترح؟','كيف تقيس الأثر؟'].map(label=><Field key={label} label={label}><textarea name={label} required maxLength={950} className={inputClass}/></Field>)}
          <button className={actionClass}>نقل المسودة إلى نموذج الفكرة</button>
        </form>}
        {analytics&&tenant&&<Outcomes mode={analytics} ideas={ideas} departments={tenant.departments} challenges={challenges} language={language}
          timezone={tenant.timezone??'UTC'} preview={preview} sample={sampleOutcomes} peopleCount={people.length}
          openIdea={id=>choose(analytics==='history'?'ideas':'impact',id)}/>}
        {tab==='reports'&&!analytics&&<div className="space-y-4">
          <p className="text-sm text-muted">{t('توزيع السجلات المتاحة في هذا النطاق. ليست هذه إحصاءات المؤسسة الكاملة.','Breakdown of records returned for this scope, not institution-wide totals.')}</p>
          {report.map(([label,count])=><div key={label}><div className="flex justify-between text-sm font-semibold"><span>{label}</span><b>{count}</b></div><progress aria-label={label} className="h-2 w-full overflow-hidden rounded-full accent-accent" value={count} max={Math.max(1,...report.map(([,n])=>n))}/></div>)}
        </div>}
        {tab==='identity'&&tenant?.identity&&<IdentityDirectory entries={tenant.identity} language={language} timezone={tenant.timezone}/>}
        {tab==='invitations'&&tenant?.role==='institution-administrator'&&<InvitationPanel departments={tenant.departments} language={language}/>}
        {tab==='departments'&&tenant&&<div className="space-y-3">
          {tenant.departments.length?<ul className="divide-y divide-line">{tenant.departments.map(department=><li key={department.id} className="flex min-h-12 items-center gap-3 py-2 text-sm"><Icon name="layers" className="text-accent" size={18}/><bdi className="font-semibold">{department.name}</bdi><SampleLabel/></li>)}</ul>:<Empty>{t('لا توجد أقسام نشطة في نطاقك.','No active departments are returned for this scope.')}</Empty>}
          <Notice title={t('نطاق الأقسام','Department scope')}>{tenant.role==='department-manager'?t('تظهر الأقسام المعيّنة لك فقط.','Only your assigned departments are shown.'):t('الأقسام النشطة المتاحة. تعديلها غير متاح من هذه الواجهة.','Available active departments. Department editing is not connected in this frontend.')}</Notice>
        </div>}
        {tab==='settings'&&tenant?.role==='institution-administrator'&&<BrandingPanel brand={tenant.brand} language={language} appearance={tenant.appearance} timezone={tenant.timezone} defaultLanguage={tenant.defaultLanguage} englishEnabled={tenant.englishEnabled} aiOptIn={tenant.aiOptIn}/>}
        {tab==='profile'&&tenant&&<div className="space-y-4"><dl className="divide-y divide-line">
          {[[t('الاسم','Name'),name],[t('بريد العمل','Work email'),tenant.profileEmail??'—'],[t('المؤسسة','Institution'),tenant.brand.name],[t('الدور في هذه المساحة','Workspace role'),roleName(tenant.role,language)]].map(([label,value])=><div key={label} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><dt className="text-muted">{label}</dt><dd className="font-bold wrap-anywhere"><bdi>{value}</bdi></dd></div>)}
        </dl><Notice title={t('الملف الشخصي للعرض','Profile is read-only')}>{t('تعديل بيانات الحساب واستعادته غير متاح هنا.','Account editing and recovery are not available here.')}</Notice>{!preview&&<SignOut language={language}/>}</div>}
        {tab==='notifications'&&tenant&&<NotificationCenter language={language} timezone={tenant.timezone??'UTC'} feed={{status:'ready',items:activity}} open={choose}
          sample={unread?{unread,markRead:ids=>setReadItems(old=>new Set([...old,...ids])),preferences,toggle:id=>setPreferences(old=>({...old,[id]:!(old[id]??(id!=='email'))}))}:undefined}/>}
        {tab==='communications'&&tenant&&<InternalCommunication key={`${workflowRevision}/${initialIdea??''}`} language={language} timezone={tenant.timezone??'UTC'} role={tenant.role} departments={tenant.departments}
          sample={sample} entries={demoAnnouncements} initialId={initialIdea} onUpdate={sample?(item,remove)=>setAnnouncements(old=>remove?old.filter(a=>a.id!==item.id):old.some(a=>a.id===item.id)?old.map(a=>a.id===item.id?item:a):[item,...old]):undefined}/>}
        {delivery&&<ApprovedDelivery key={`${workflowRevision}/${initialIdea??''}`} ideas={ideas} language={language} timezone={tenant?.timezone} manager={manager} initialId={initialIdea} preview={preview} completion={completion}/>}
        {recognition&&<Recognition ideas={ideas} language={language} timezone={tenant?.timezone??undefined} preview={preview} audience={tab==='paid'?'approved':role==='hr'?'review':'history'}
          reviewAction={role==='hr'?row=><Mutation action="reward" id={row.id} button={preview?t('معاينة اعتماد المكافأة','Preview reward approval'):t('اعتماد أمر المكافأة','Approve reward')}
            onSaved={()=>{setSaved(t('تم تسجيل اعتماد المكافأة دون صرف.','Reward approval recorded. No payment was issued.'));pageHeading.current?.focus()}}
            onPreview={preview?()=>{const at=new Date().toISOString();setSampleApprovals(old=>({...old,[row.id]:at}));setSaved(t('تغيّر الاعتماد في المعاينة فقط. لم تُرسل بيانات.','Sample approval updated in this preview only. No data was sent.'));pageHeading.current?.focus()}:undefined}>
            <p className="text-sm text-muted">{t('الاعتماد لا يرسل دفعة مالية.','Approval does not issue a payment.')}</p>
          </Mutation>:undefined}/>}
        {ideaWorkflow&&<IdeaWorkflow key={workflowRevision} items={tab==='evaluations'?ideas:manager&&tab==='queue'?reviewed:queues[tab]??ideas} records={ideas} audience={role} language={language} timezone={tenant.timezone??'UTC'} preview={preview} mode={tab} initialId={initialIdea} actions={evaluationActions}/>}
        {tab==='priorities'&&<p className="mb-4 text-sm text-muted">الأفكار المقيّمة مرتبة من الأعلى إلى الأقل حسب درجة الجدوى والأثر.</p>}
        {form==='idea'&&role==='employee'&&<div className="max-w-3xl space-y-4 rounded-xl border border-line bg-canvas p-4 sm:p-6">
          <p className="text-sm leading-7 text-muted">{t('قدّم فكرة مستقلة أو اربطها بتحدٍّ مفتوح. لا تذكر اسمك أو معلومات تدل على هويتك.','Submit an independent idea or link it to an open challenge. Leave out your name and other identifying details.')}</p>
          <Mutation action="idea" blocked={unavailableChallenge} button={t('مراجعة الفكرة','Review idea')} onSaved={()=>{choose('ideas');setSaved(t('تم إرسال الفكرة.','Idea submitted.'))}} reviewContent={fields=><div className="mt-2 space-y-1 border-t border-line pt-2">
            <p className="font-bold wrap-anywhere" dir="auto">{String(fields.get('title'))}</p>
            <p className="text-muted"><bdi>{open.find(c=>c.id===fields.get('challenge'))?.title??t('فكرة مستقلة','Independent idea')}</bdi></p>
            <p className="whitespace-pre-wrap wrap-anywhere" dir="auto">{String(fields.get('description'))}</p>
          </div>}>
            <Field label={t('التحدي (اختياري)','Challenge (optional)')}><select name="challenge" className={inputClass} value={selectedChallenge} onChange={e=>setSelectedChallenge(e.target.value)}>
              {unavailableChallenge&&<option value={selectedChallenge} disabled>{t('التحدي لم يعد متاحًا، اختر مجددًا','Challenge unavailable; choose again')}</option>}
              <option value="">{t('فكرة مستقلة','Independent idea')}</option>{open.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
            </select></Field>
            <Field label={t('عنوان الفكرة','Idea title')}><input name="title" className={inputClass} required maxLength={120} dir="auto"/></Field>
            <Field label={t('وصف الفكرة','Idea description')}><textarea defaultValue={draft} name="description" className={inputClass} required maxLength={3000} rows={6} dir="auto" aria-describedby="madar-idea-help"/></Field>
            <p id="madar-idea-help" className="text-sm leading-7 text-muted">{t('اشرح المشكلة والحل، وأضف الأثر المتوقع والموارد وصعوبة التنفيذ إن أمكن. تُحفظ هذه التفاصيل في وصف واحد (٣٠٠٠ حرف كحد أقصى). المرفقات غير متاحة.','Describe the problem and solution. Include expected benefits, resources, and implementation difficulty if known. These are saved as one description (3,000 characters max). Attachments are unavailable.')}</p>
          </Mutation>
        </div>}
        {form==='account'&&<div className="mb-4 rounded-xl bg-soft p-4"><Mutation action="account" button="إنشاء الحساب"><div className="grid gap-3 sm:grid-cols-2"><Field label="الاسم"><input name="name" className={inputClass} required minLength={2} maxLength={100}/></Field><Field label="القسم"><input name="department" className={inputClass} maxLength={100}/></Field><Field label="بريد العمل"><input type="email" name="email" className={inputClass} required dir="ltr" autoComplete="off"/></Field><Field label="الدور"><select name="role" className={inputClass}><option value="employee">موظف</option><option value="evaluator">مُقيّم</option></select></Field></div><Field label="كلمة المرور الأولية (١٢ حرفًا على الأقل)"><input type="password" name="password" required minLength={12} maxLength={72} className={inputClass} autoComplete="new-password" dir="ltr"/></Field><p className="text-sm text-muted">شارك بيانات الدخول مع صاحب الحساب عبر قناة آمنة. لا يتم إرسال رسالة تلقائيًا.</p></Mutation></div>}
        {form==='challenge'&&manager&&(tenant&&!tenant.allowUnowned&&!tenant.departments.length?<Notice title={t('إطلاق التحدي غير متاح','Challenge launch unavailable')}>{t('لا يوجد قسم نشط معيّن لك.','You do not have an assigned active department.')}</Notice>:<div className="max-w-3xl space-y-4 rounded-xl border border-line bg-canvas p-4 sm:p-6">
          <p className="text-sm leading-7 text-muted">{t('يبدأ استقبال الأفكار فور الإطلاق. لا توجد مسودات أو جدولة للنشر.','Submissions open immediately after launch. Drafts and scheduled publishing are unavailable.')}</p>
          <Mutation action="challenge" button={t('إطلاق التحدي','Launch challenge')} onSaved={()=>{choose('challenges');setSaved(t('تم إطلاق التحدي.','Challenge launched.'))}}>
            <Field label={t('عنوان التحدي','Challenge title')}><input name="title" required maxLength={120} className={inputClass} dir="auto"/></Field>
            <Field label={t('هدف التحدي','Challenge objective')}><textarea name="objective" required maxLength={2500} className={inputClass} rows={5} dir="auto"/></Field>
            <div className="grid gap-3 lg:grid-cols-3">
              <Field label={t('القسم المسؤول','Owning department')}><select name="owningDepartment" className={inputClass} defaultValue="" required={tenant?!tenant.allowUnowned:false}><option value="">{tenant&&!tenant.allowUnowned?t('اختر القسم','Select department'):t('المؤسسة','Institution')}</option>{tenant?.departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
              <Field label={t('الموعد النهائي بتوقيت UTC','Deadline (UTC)')}><input name="deadline" type="date" aria-describedby="madar-deadline-help" required className={inputClass}/></Field>
              <Field label={t('الميزانية (د.أ)','Budget (JOD)')}><input name="budget" type="number" min={0} max={1000000000} step=".01" defaultValue={0} required className={inputClass}/></Field>
            </div>
            <p id="madar-deadline-help" className="text-sm leading-7 text-muted">{t('يُغلق استقبال الأفكار بنهاية اليوم المحدد بتوقيت UTC. القسم المسؤول يحدّد صلاحيات الإدارة وليس جمهور التحدي.','Submissions end at the end of the selected UTC day. The owning department determines management access, not the audience.')}</p>
          </Mutation>
        </div>)}
        {tab==='people'&&(tenant?.role==='department-manager'&&!preview?<Notice icon="people" title={t('دليل القسم غير متاح','Department roster unavailable')}>{t('لا يعرض العقد الحالي موظفي القسم. لن يظهر دليل المؤسسة بدلًا منه.','The current contract does not return a department roster. The institution-wide directory is not shown in its place.')}</Notice>:members.length?<ul className="divide-y divide-line">{members.map(p=><li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="min-w-0 wrap-anywhere"><bdi className="font-bold">{p.name}</bdi><bdi className="block text-muted">{p.email}</bdi></span>{!tenant&&<Badge>{roleLabels[p.role]}</Badge>}</li>)}</ul>:<Empty>{term?t('لا توجد نتائج مطابقة.','No matching results.'):t('لا توجد حسابات لعرضها.','No accounts to display.')}</Empty>)}
        {tab==='challenges'&&(manager||role==='employee')&&<ChallengeCatalog key={`${workflowRevision}/${initialIdea??''}`} initialId={initialIdea} items={manager?challenges:open} manager={manager} ideas={ideas} timezone="UTC" compose={compose}/>}
        {tab==='audit'&&<ActivityList events={events} language={language} timezone={tenant?.timezone}/>}
        {list&&(list.length?<div className="grid gap-3 xl:grid-cols-2">
          {list.map(i=><article key={i.id} className="min-w-0 space-y-3 rounded-xl border border-line p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg font-bold wrap-anywhere" dir="auto">{i.title}</h2><State idea={i}/><SampleLabel/></div>{role!=='hr'&&i.description&&<p className="whitespace-pre-wrap wrap-break-word text-sm leading-7 text-muted" dir="auto">{i.description}</p>}
            {role==='employee'&&tab==='ideas'&&<p className="text-sm text-muted">{i.challengeId?<>{t('تحدٍّ مرتبط:','Linked challenge:')} <bdi>{challenges.find(c=>c.id===i.challengeId)?.title??t('غير متاح في القائمة الحالية','Unavailable in the current list')}</bdi></>:t('فكرة مستقلة','Independent idea')}</p>}
            <Workflow idea={i}/>
            {role!=='hr'&&i.score!=null&&<p className="text-sm"><b>{t('تقييم الخبير:','Evaluator score:')}</b> <bdi>{i.score}/100</bdi>{role!=='employee'&&i.recommendation&&<span dir="auto"> · {i.recommendation}</span>}</p>}
            {role!=='hr'&&role!=='evaluator'&&i.rationale&&<p className="rounded-lg bg-canvas p-2.5 text-sm" dir="auto"><b>{t('سبب القرار:','Decision rationale:')}</b> {i.rationale}</p>}
            {tenant&&tab==='assign'&&<Mutation action="assign-evaluator" id={i.id} button={t('إسناد التقييم','Assign evaluation')}><Field label={t('المُقيّم','Evaluator')}><select name="evaluator" className={inputClass} required defaultValue={i.assignedEvaluator??''}><option value="">{t('اختر مُقيّمًا','Choose an evaluator')}</option>{tenant.evaluators.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field></Mutation>}
            {role==='evaluator'&&tab==='queue'&&<details className="rounded-lg bg-canvas p-3"><summary className="min-h-11 cursor-pointer pt-2 text-sm font-bold text-accent">{t('تقييم الفكرة','Evaluate idea')}</summary><Mutation action="evaluate" id={String(i.id)} button={t('إرسال التوصية','Submit recommendation')}><Field label={t('الجدوى والأثر (من ١٠٠)','Feasibility and impact (out of 100)')}><input name="score" type="number" required min={0} max={100} className={inputClass}/></Field><Field label={t('التوصية وملاحظات الجدوى','Recommendation and feasibility notes')}><textarea name="recommendation" required maxLength={1500} rows={3} className={inputClass}/></Field></Mutation></details>}
            {role==='management'&&tab==='queue'&&<details className="rounded-lg bg-canvas p-3"><summary className="min-h-11 cursor-pointer pt-2 text-sm font-bold text-accent">{t('اتخاذ القرار','Make a decision')}</summary><Mutation action="decide" id={String(i.id)} button={t('توثيق القرار','Record decision')}><Field label={t('القرار','Decision')}><select name="decision" required defaultValue="" className={inputClass}><option disabled value="">{t('اختر القرار','Choose a decision')}</option><option value="approved">{t('اعتماد','Approve')}</option><option value="declined">{t('عدم الاعتماد','Decline')}</option></select></Field><Field label={t('سبب القرار','Decision rationale')}><textarea name="rationale" required maxLength={1500} rows={3} className={inputClass}/></Field></Mutation></details>}
            {role==='management'&&tab==='impact'&&!i.completed&&<details className="rounded-lg bg-canvas p-3"><summary className="min-h-11 cursor-pointer pt-2 text-sm font-bold text-accent">{t('تسجيل اكتمال التنفيذ','Record completion')}</summary><Mutation action="complete" id={String(i.id)} button={t('حفظ النتيجة الفعلية','Save actual results')}><div className="grid gap-3 sm:grid-cols-2"><Field label={t('الوفورات الفعلية (د.أ)','Actual savings (JOD)')}><input name="savings" type="number" min={0} max={1000000000} step=".01" required className={inputClass}/></Field><Field label={t('تكلفة التنفيذ (د.أ)','Delivery cost (JOD)')}><input name="cost" type="number" min={0} max={1000000000} step=".01" required className={inputClass}/></Field></div></Mutation></details>}
            {i.completed&&<p className="text-sm text-muted">{t('صافي المنفعة:','Net benefit:')} <bdi>{financial(i).net===null?'—':money(financial(i).net!)}</bdi></p>}
            {(tab==='paid'||tab==='reward'&&role!=='hr')&&<Badge>{i.rewardApproved?t('تم الاعتماد','Approved'):t('بانتظار اعتماد الموارد البشرية','Awaiting HR approval')}</Badge>}
            {role==='hr'&&tab==='reward'&&(i.rewardApproved?<Badge>{t('تم الاعتماد','Approved')}</Badge>:<Mutation action="reward" id={String(i.id)} button={t('اعتماد أمر المكافأة','Approve reward')}><p className="text-sm text-muted">{t('الاعتماد يُحفظ في السجل ولا يرسل دفعة مالية.','Approval is recorded. It does not issue a payment.')}</p></Mutation>)}
          </article>)}
        </div>:<Empty>{term?t('لا توجد نتائج مطابقة.','No matching results.'):tab==='ideas'&&role==='employee'?t('لم تقدّم أي أفكار بعد. قدّم فكرة مستقلة أو شارك في تحدٍّ مفتوح.','No ideas submitted yet. Start with an independent idea or an open challenge.'):tab==='reward'?t('لا توجد مبادرات مؤهلة للمكافأة في هذه القائمة حاليًا.','No initiatives are eligible for rewards in this list.'):t('لا توجد عناصر في هذه القائمة حاليًا.','No items are available in this list.')}</Empty>)}
      </section>}
      {preview&&previewDelivery&&<div hidden={tab!=='impact'&&tab!=='reports'}>{previewDelivery(tab==='reports')}</div>}
    </WorkspaceShell>
  </ScopeKey.Provider></PreviewMode.Provider></WorkspaceLanguage.Provider>
}
