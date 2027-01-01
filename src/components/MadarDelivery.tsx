import { useState, type ReactNode } from 'react'
import { formatDate, Notice } from './MadarInstitutionPages'
import { inputClass } from './MadarSignIn'
import type { IdeaRow } from './MadarIdeaWorkflow'
import { ui, type UiLanguage } from './madar-workspace-model'

export const deliveryTile='min-w-0 rounded-lg border border-line bg-canvas p-3 sm:p-4'
const metricTone={neutral:'madar-night:text-info',positive:'madar-night:text-positive',negative:'madar-night:text-danger',calculated:'madar-night:text-accent'} as const
export function DeliveryMetrics({items}:{items:[string,string|number,(keyof typeof metricTone)?][]}) {
  return <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">{items.map(([label,value,tone])=><div className={`${deliveryTile} madar-night:bg-inset`} key={label}><dt className="text-sm text-muted wrap-anywhere">{label}</dt><dd className={`mt-1 text-xl font-bold tabular-nums wrap-anywhere ${tone?metricTone[tone]:''}`}><bdi>{value}</bdi></dd></div>)}</dl>
}

export function ApprovedDelivery({ideas,language,timezone,manager,initialId,completion,preview,report=false}:{
  ideas:IdeaRow[];language:UiLanguage;timezone?:string|null;manager:boolean;initialId?:string;completion?:(idea:IdeaRow)=>ReactNode;preview:boolean;report?:boolean
}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('')
  const [department,setDepartment]=useState('')
  const approved=ideas.filter(i=>i.decision==='approved')
  const departments=[...new Set(approved.flatMap(i=>i.department?[i.department]:[]))].sort((a,b)=>a.localeCompare(b,language))
  const filtered=approved.filter(i=>(!status||(status==='complete')===!!i.completed)&&(!department||department===i.department)&&
    `${i.title} ${i.challengeTitle??''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const completed=filtered.filter(i=>i.completed)
  const measured=completed.filter(i=>i.savings!=null&&i.cost!=null)
  const savings=measured.reduce((sum,i)=>sum+i.savings!,0)
  const cost=measured.reduce((sum,i)=>sum+i.cost!,0)
  const money=(n:number)=>new Intl.NumberFormat(language,{style:'currency',currency:'JOD'}).format(n)
  const missing=t('غير مسجّل','Not recorded')
  const done=t('اكتمل التنفيذ','Delivery completed')
  const pending=t('لم يُسجّل الاكتمال','Completion not recorded')
  return <div className="space-y-4">
    <Notice icon="layers" title={t('المبادرات المعتمدة','Approved initiatives')}>{preview?t('هذا مثال لمسار الأفكار. لوحة المشاريع التجريبية منفصلة أدناه.','This is a sample of the idea workflow. The demo project board is separate below.'):t('هذه أفكار معتمدة، لا سجلات مشاريع مستقلة. لا تتوفر إدارة الفريق أو المهام أو المراحل للمبادرات الفعلية.','These are approved ideas, not standalone project records. Project conversion, team management, tasks and milestones are not available in the live workspace.')}</Notice>
    <p className="text-sm leading-6 text-muted">{t('الأرقام تخص النتائج المعروضة من السجلات المتاحة في نطاقك الحالي فقط.','Figures reflect the displayed results from records available in your current scope, not institution-wide totals.')}</p>
    {!report&&<div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      <label className="min-w-0 text-sm font-bold">{t('بحث في المبادرات','Search initiatives')}<input className={inputClass} type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="min-w-0 text-sm font-bold">{t('حالة الاكتمال','Completion status')}<select className={inputClass} value={status} onChange={e=>setStatus(e.target.value)}><option value="">{t('جميع الحالات','All statuses')}</option><option value="pending">{pending}</option><option value="complete">{done}</option></select></label>
      {manager&&departments.length>0&&<label className="min-w-0 text-sm font-bold">{t('القسم','Department')}<select className={inputClass} value={department} onChange={e=>setDepartment(e.target.value)}><option value="">{t('جميع الأقسام','All departments')}</option>{departments.map(d=><option value={d} key={d}>{d}</option>)}</select></label>}
    </div>}
    <DeliveryMetrics items={[[t('مبادرات معتمدة','Approved initiatives'),filtered.length],[pending,filtered.length-completed.length],[done,completed.length],[t('صافي الوفر المسجّل','Recorded net savings'),measured.length?money(savings-cost):'—']]}/>
    {manager&&<p role="status" className="text-sm leading-6 text-muted">{t('الوفورات المسجّلة','Recorded savings')}: <bdi>{measured.length?money(savings):'—'}</bdi> · {t('التكلفة المسجّلة','Recorded cost')}: <bdi>{measured.length?money(cost):'—'}</bdi> · {t('السجلات المكتملة ذات القياسات','Completed records with both amounts')}: <bdi>{measured.length}/{completed.length}</bdi></p>}
    {!report&&(filtered.length?<ul className="space-y-2">{filtered.map(i=>{
      const events=[[i.createdAt,t('تقديم الفكرة','Idea submitted')],[i.reviewedAt,t('حفظ التقييم','Evaluation recorded')],[i.decidedAt,t('اعتماد الفكرة','Idea approved')]]
      return <li key={i.id} className={deliveryTile}><details open={initialId===i.id||undefined}>
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-bold wrap-anywhere"><bdi>{i.title}</bdi><span className={`ms-3 inline-block rounded-full bg-soft px-2 py-1 text-xs text-accent ${i.completed?'madar-night:bg-positive-surface madar-night:text-positive':'madar-night:text-warning'}`}>{i.completed?done:pending}</span></summary>
        <div className="space-y-4 border-t border-line pt-4">
          {i.description&&<p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{i.description}</p>}
          <p className="text-sm text-muted wrap-anywhere">{[i.department,i.challengeTitle].filter(Boolean).join(' · ')||t('لا تتوفر تسمية للقسم أو التحدي.','No department or challenge label is available.')}</p>
          {i.rationale&&<p className="text-sm wrap-anywhere"><strong>{t('مبرر الاعتماد','Approval rationale')}: </strong><bdi>{i.rationale}</bdi></p>}
          {events.some(([date])=>date)&&<div><h2 className="mb-2 text-sm font-bold">{t('سجل مراحل الفكرة','Idea timeline')}</h2><ol className="space-y-1 border-s-2 border-line ps-3 text-sm text-muted">{events.map(([date,label])=>date&&<li key={label}>{label} · <time dateTime={date}>{formatDate(date,language,timezone??'UTC')}</time></li>)}</ol></div>}
          {i.completed?<div><p className="text-sm">{t('الوفورات الفعلية','Actual savings')}: <bdi>{i.savings==null?missing:money(i.savings)}</bdi> · {t('التكلفة الفعلية','Actual cost')}: <bdi>{i.cost==null?missing:money(i.cost)}</bdi></p><p className="mt-1 text-sm text-muted">{t('لا يتضمن السجل تاريخ اكتمال التنفيذ.','The record does not include a delivery completion date.')}</p></div>
            :manager&&completion?.(i)}
        </div>
      </details></li>
    })}</ul>:<p className={`${deliveryTile} text-sm text-muted`} role="status">{approved.length?t('لا توجد مبادرات تطابق عوامل التصفية.','No initiatives match the filters.'):t('لا توجد مبادرات معتمدة في السجلات المتاحة.','No approved initiatives in the available records.')}</p>)}
  </div>
}
