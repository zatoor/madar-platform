import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Idea } from '@/payload-types'
import { formatDate, Notice } from './MadarInstitutionPages'
import { outline, panel } from './MadarInstitutionUI'
import { inputClass } from './MadarSignIn'
import { ui, type UiLanguage } from './madar-workspace-model'

export type IdeaRow=Pick<Idea,'id'|'title'|'description'|'score'|'recommendation'|'decision'|'rationale'|'completed'|'savings'|'cost'|'rewardApproved'|'reviewedAt'|'decidedAt'|'rewardApprovedAt'>&{
  createdAt?:string; assignedEvaluator?:string; evaluatorName?:string; awaitingManagement?:boolean;
  department?:string; departmentId?:string; challengeId?:string; challengeTitle?:string; challengeLinked?:boolean; submittedBy?:string;
  sampleStage?:'in-progress'|'evaluation-complete'|'improvement'; sampleFeedback?:string;
}
type Audience='employee'|'evaluator'|'management'
type Translate=(ar:string,en:string)=>string
const definitions={
  pending:['بانتظار التقييم','Pending evaluation'],
  assigned:['تم إسناد التقييم','Assigned for evaluation'],
  'in-progress':['قيد التقييم · مثال','Under evaluation · sample'],
  evaluated:['اكتمل التقييم','Evaluation completed'],
  review:['بانتظار قرار الإدارة','Awaiting management decision'],
  approved:['معتمدة','Accepted'],
  declined:['مرفوضة','Rejected'],
  improvement:['تحتاج إلى تحسين · مثال','Needs improvement · sample'],
} as const
type Stage=keyof typeof definitions
const stageLabel=(stage:Stage,t:Translate)=>t(definitions[stage][0],definitions[stage][1])
export function ideaStage(idea:IdeaRow,audience:Audience,preview=false):Stage {
  if(preview&&idea.sampleStage==='in-progress')return 'in-progress'
  if(preview&&idea.sampleStage==='evaluation-complete')return 'evaluated'
  if(audience==='evaluator')return idea.score==null?'assigned':idea.awaitingManagement?'review':'evaluated'
  if(preview&&idea.sampleStage==='improvement')return 'improvement'
  if(idea.decision)return idea.decision
  if(idea.score!=null)return 'review'
  return audience==='management'&&idea.assignedEvaluator?'assigned':'pending'
}

const criteria=[
  ['الأثر','Impact','ما القيمة التي قد تحققها الفكرة؟','What value could the idea create?'],
  ['الجدوى','Feasibility','ما مدى واقعية التنفيذ؟','How realistic is implementation?'],
  ['الابتكار','Innovation','ما الجديد في الحل المقترح؟','What is original about the solution?'],
  ['التوافق الاستراتيجي','Strategic alignment','كيف تخدم الفكرة أولويات المؤسسة؟','How does the idea support institutional goals?'],
  ['الموارد المطلوبة','Resource requirements','ما الوقت والمهارات والميزانية المطلوبة؟','What time, skills, and budget would it need?'],
  ['قابلية التوسع','Scalability','هل يمكن تطبيقها في أقسام أخرى؟','Could it expand to other departments?'],
  ['القيمة المتوقعة','Expected value','ما المنافع التي يمكن قياسها؟','What benefits could be measured?'],
] as const

export function EvaluationCriteria({language}:{language:UiLanguage}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  return <details className="rounded-lg border border-line bg-canvas px-3">
    <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-accent">{t('دليل معايير التقييم','Evaluation criteria guide')}</summary>
    <p className="pb-3 text-sm text-muted">{t('تُحفظ درجة واحدة للأثر والجدوى من ٠ إلى ١٠٠. المعايير الأخرى أسئلة إرشادية للتوصية وليست درجات منفصلة.','One combined impact and feasibility score (0–100) is recorded. The other criteria guide the recommendation; they are not separately scored.')}</p>
    <dl className="grid gap-3 pb-4 sm:grid-cols-2">{criteria.map(([ar,en,arPrompt,enPrompt])=><div key={en}><dt className="text-sm font-bold">{t(ar,en)}</dt><dd className="text-sm text-muted">{t(arPrompt,enPrompt)}</dd></div>)}</dl>
  </details>
}

function SampleScoring({t}:{t:Translate}) {
  const [method,setMethod]=useState<'RICE'|'ICE'>('RICE')
  const impact=['الأثر','Impact','قيمة التغيير المتوقعة','Expected value of the change','عالٍ','High','متوسط','Medium']
  const confidence=['الثقة','Confidence','قوة الأدلة وراء التقدير','Strength of the evidence','٨٠٪','80%','٦٠٪','60%']
  const rows=method==='RICE'?[
    ['الوصول','Reach','عدد الأشخاص المتأثرين','People affected','٢٤٠','240','١٢٠','120'],impact,confidence,
    ['الجهد','Effort','الوقت اللازم للتنفيذ','Delivery effort','٤ أسابيع','4 weeks','أسبوعان','2 weeks'],
  ]:[impact,confidence,['السهولة','Ease','مدى سهولة التجربة','How easy it is to run a pilot','متوسطة','Moderate','عالية','High']]
  return <section className={`${panel} space-y-3 p-4`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{t('مقارنة RICE وICE · بيانات افتراضية','RICE / ICE comparison · Sample data')}</h3>
      <div className="flex gap-2" aria-label={t('طريقة المقارنة','Comparison method')}>{(['RICE','ICE'] as const).map(m=><button key={m} className={`${outline} aria-pressed:border-accent aria-pressed:bg-soft`} type="button" aria-pressed={method===m} onClick={()=>setMethod(m)}>{m}</button>)}</div>
    </div>
    <p className="text-sm text-muted">{t('مقارنة توضيحية بين مقترحين افتراضيين؛ لا تُحتسب أو تُحفظ نتائج رسمية.','Illustrative comparison of two fictional proposals. No official score is calculated or saved.')}</p>
    <table className="w-full table-fixed border-collapse text-start text-sm"><thead><tr className="border-b border-line text-start"><th scope="col" className="w-1/2 py-2 pe-2 text-start">{t('المعيار','Criterion')}</th><th scope="col" className="px-1 text-start">{t('المقترح أ','Proposal A')}</th><th scope="col" className="px-1 text-start">{t('المقترح ب','Proposal B')}</th></tr></thead>
      <tbody>{rows.map(([ar,en,whyAr,whyEn,aAr,aEn,bAr,bEn])=><tr key={en} className="border-b border-line"><th scope="row" className="py-2 pe-2 text-start">{t(ar,en)}<span className="block font-normal text-muted">{t(whyAr,whyEn)}</span></th><td className="px-1 font-bold">{t(aAr,aEn)}{en==='Confidence'&&<meter aria-hidden="true" min={0} max={100} value={80} className="block w-full"/>}</td><td className="px-1 font-bold">{t(bAr,bEn)}{en==='Confidence'&&<meter aria-hidden="true" min={0} max={100} value={60} className="block w-full"/>}</td></tr>)}</tbody>
    </table>
  </section>
}

function Picker({label,value,change,options}:{label:string;value:string;change:(s:string)=>void;options:[string,string][]}) {
  return <label className="min-w-0 text-sm font-bold">{label}<select className={inputClass} value={value} onChange={e=>change(e.target.value)}>{options.map(([key,text])=><option key={key} value={key}>{text}</option>)}</select></label>
}

function IdeaBadge({stage,t}:{stage:Stage;t:Translate}) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${stage==='approved'?'bg-positive/10 text-positive':stage==='declined'||stage==='improvement'?'bg-warning/10 text-warning':'bg-soft text-accent'}`}>{stageLabel(stage,t)}</span>
}

function Timeline({idea,audience,stage,t,language,timezone}:{idea:IdeaRow;audience:Audience;stage:Stage;t:Translate;language:UiLanguage;timezone:string}) {
  const stops:[string,string|undefined|null][]=[
    [t('تم التقديم','Submitted'),idea.createdAt],
    [idea.score!=null?t('اكتمل التقييم','Evaluation completed'):t('التقييم','Evaluation'),idea.reviewedAt],
    [t('مراجعة الإدارة','Management review'),null],
    [stage==='approved'?t('معتمدة','Accepted'):stage==='declined'?t('مرفوضة','Rejected'):stage==='improvement'?t('تحتاج إلى تحسين · مثال','Needs improvement · sample'):t('القرار','Decision'),idea.decidedAt],
  ]
  if(audience==='evaluator')stops.splice(stage==='review'?3:2)
  const active=stage==='approved'||stage==='declined'||stage==='improvement'?3:stage==='review'?2:1
  return <ol aria-label={t('مراحل الفكرة','Idea progress')} className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr">
    {stops.map(([label,date],i)=><li key={label} aria-current={i===active?'step':undefined} className={`border-s-4 ps-3 text-sm ${i<active?'border-positive':i===active?'border-accent font-bold text-ink':'border-line text-muted'}`}><span className="block">{i+1}. {label}</span>{date&&<time dateTime={date} className="text-muted">{formatDate(date,language,timezone)}</time>}</li>)}
  </ol>
}

export function IdeaWorkflow({items,records=items,audience,language,timezone='UTC',preview=false,actions,mode,initialId}:{items:IdeaRow[];records?:IdeaRow[];audience:Audience;language:UiLanguage;timezone?:string;preview?:boolean;actions?:(idea:IdeaRow)=>ReactNode;mode:string;initialId?:string}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const [search,setSearch]=useState('')
  const [status,setStatus]=useState('')
  const [department,setDepartment]=useState('')
  const [challenge,setChallenge]=useState('')
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [order,setOrder]=useState('new')
  const [page,setPage]=useState(1)
  const [selected,setSelected]=useState(initialId)
  const heading=useRef<HTMLHeadingElement>(null)
  const returnTo=useRef<string>(null)
  const listId=useId()
  useEffect(()=>{
    if(preview)return
    const onPop=()=>setSelected(new URLSearchParams(window.location.search).get('record')??undefined)
    window.addEventListener('popstate',onPop)
    return ()=>window.removeEventListener('popstate',onPop)
  },[preview])
  function open(id?:string){
    setSelected(id)
    if(!preview){
      const url=new URL(window.location.href)
      if(id)url.searchParams.set('record',id);else url.searchParams.delete('record')
      if(url.href!==window.location.href)window.history.pushState(null,'',url)
    }
  }
  useEffect(()=>{
    if(selected)heading.current?.focus()
    else if(returnTo.current){(document.getElementById(`${listId}-${returnTo.current}`)??heading.current)?.focus();returnTo.current=null}
  },[selected,listId])
  const stage=(i:IdeaRow)=>ideaStage(i,audience,preview)
  const departmentLabel=(i:IdeaRow)=>i.department??t('غير متاح','Not provided')
  const challengeLabel=(i:IdeaRow)=>i.challengeTitle??(i.challengeId||i.challengeLinked?t('تحدٍّ مرتبط · الاسم غير متاح','Linked challenge · name unavailable'):t('فكرة مستقلة','Independent idea'))
  const departments=[...new Set(items.flatMap(i=>i.department?[i.department]:[]))]
  const challenges=[...new Map(items.flatMap(i=>i.challengeId&&i.challengeTitle?[[i.challengeId,i.challengeTitle] as const]:[]))]
  const all=t('الكل','All')
  const dateKey=(value?:string)=>{
    if(!value||!Number.isFinite(Date.parse(value)))return ''
    try{return new Intl.DateTimeFormat('sv-SE',{timeZone:timezone}).format(new Date(value))}
    catch{return value.slice(0,10)}
  }
  const statuses=(audience==='evaluator'?['assigned','evaluated','review']:audience==='employee'?['pending','review','approved','declined']:['pending','assigned','review','approved','declined']) as Stage[]
  if(preview){statuses.push('in-progress');if(!statuses.includes('evaluated'))statuses.push('evaluated');if(audience!=='evaluator')statuses.push('improvement')}
  const visible=items.filter(i=>{
    const day=dateKey(i.createdAt)
    return (!status||stage(i)===status)&&(!department||i.department===department)&&(!challenge||i.challengeId===challenge)
      &&(!from||(!!day&&day>=from))&&(!to||(!!day&&day<=to))
      &&[i.title,i.description,i.department,i.challengeTitle].some(value=>value?.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  }).sort((a,b)=>order==='title'?a.title.localeCompare(b.title,language):order==='score'?(b.score??-1)-(a.score??-1):(order==='old'?1:-1)*((a.createdAt??'').localeCompare(b.createdAt??'')))
  const totalPages=Math.max(1,Math.ceil(visible.length/8))
  const currentPage=Math.min(page,totalPages)
  const change=(setter:(s:string)=>void)=>(s:string)=>{setter(s);setPage(1)}
  const current=records.find(i=>i.id===selected)
  const title=mode==='queue'&&audience==='management'?t('مراجعة القرارات','Decision review'):audience==='employee'?t('تتبّع أفكاري','Track my ideas'):t('مسار التقييم','Evaluation workflow')
  const meta=(i:IdeaRow)=>[
    [t('تاريخ التقديم','Submitted'),i.createdAt?formatDate(i.createdAt,language,timezone):'—'],
    [t('القسم','Department'),departmentLabel(i)],
    [t('التحدي','Challenge'),challengeLabel(i)],
    ...(i.submittedBy&&audience==='employee'?[[t('الموظف','Submitted by'),i.submittedBy]]:[]),
    ...(audience==='management'?[[t('المُقيّم','Assigned evaluator'),i.evaluatorName??(i.assignedEvaluator?t('تم الإسناد · الاسم غير متاح','Assigned · name unavailable'):t('غير مسند','Not assigned'))]]:[]),
  ]
  const back=()=>{returnTo.current=selected??null;open()}
  const sample=t('بيانات افتراضية','Sample data')
  if(selected)return <div className="space-y-4">
    <button type="button" className={outline} onClick={back}>{t('العودة إلى الأفكار','Back to ideas')}</button>
    {!current?<Notice title={t('الفكرة غير متاحة','Idea unavailable')}>{t('هذه الفكرة غير موجودة في النتائج المتاحة حاليًا.','This idea is not in the records currently available.')}</Notice>:<>
      <section className={`${panel} space-y-4 p-4 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="mb-1 text-sm font-semibold text-accent">{t('تفاصيل الفكرة','Idea details')}{preview&&` · ${sample}`}</p><h2 ref={heading} tabIndex={-1} className="text-2xl font-bold wrap-anywhere" dir="auto">{current.title}</h2></div><IdeaBadge stage={stage(current)} t={t}/></div>
        <dl className="grid gap-3 rounded-lg bg-canvas p-3 sm:grid-cols-2 lg:grid-cols-3">{meta(current).map(([label,value])=><div key={label} className="min-w-0 text-sm"><dt className="text-muted">{label}</dt><dd className="font-semibold wrap-anywhere"><bdi>{value}</bdi></dd></div>)}</dl>
        <h3 className="font-bold">{t('المقترح كما قُدّم','Proposal as submitted')}</h3>
        <p className="text-sm text-muted">{t('المشكلة والحل والمنافع والموارد والصعوبة جزء من الوصف الأصلي إن ذكرها المُقدّم.','The problem, solution, benefits, resources, and difficulty appear in the original description if provided.')}</p>
        <p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{current.description||t('لا يوجد وصف متاح.','No description available.')}</p>
      </section>
      <section className={`${panel} space-y-4 p-4 sm:p-6`}>
        <h3 className="font-bold">{t('التقدم والتقييم','Progress and evaluation')}</h3>
        <Timeline idea={current} audience={audience} stage={stage(current)} t={t} language={language} timezone={timezone}/>
        {current.score!=null&&<div className="max-w-md space-y-2"><div className="flex flex-wrap justify-between gap-2 text-sm"><span>{t('درجة الأثر والجدوى','Impact and feasibility score')}</span><b dir="ltr">{current.score} / 100</b></div><meter aria-label={t('درجة الأثر والجدوى','Impact and feasibility score')} min={0} max={100} value={current.score} className="block h-3 w-full accent-accent"/></div>}
        {audience!=='employee'&&<><EvaluationCriteria language={language}/>
          {current.recommendation&&<div><h4 className="text-sm font-bold">{t('توصية التقييم','Evaluator recommendation')}</h4><p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{current.recommendation}</p></div>}
        </>}
        {audience!=='evaluator'&&current.decision&&<div><h4 className="text-sm font-bold">{t('مبررات القرار','Decision rationale')}</h4><p className="whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{current.rationale??t('لا توجد مبررات متاحة.','No rationale available.')}</p></div>}
        {preview&&stage(current)==='improvement'&&<Notice title={t('طلب تحسين · مثال غير متصل','Improvement request · Sample only')}>{current.sampleFeedback}</Notice>}
      </section>
      {actions?.(current)}
    </>}
  </div>

  return <div className="space-y-5">
    <div><h2 ref={heading} tabIndex={-1} className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted">{t('النتائج والمؤشرات تخص السجلات المحمّلة في نطاقك فقط (حتى ١٠٠ سجل).','Results and counts cover only records loaded for your scope (up to 100).')}</p></div>
    {mode==='evaluations'&&<><p className="text-sm font-semibold text-ink">{t('إجمالي التقييمات المكتملة:','Total completed evaluations:')} <bdi className="tabular-nums">{items.filter(i=>i.score!=null).length}</bdi></p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
      {statuses.map(s=><button key={s} type="button" aria-pressed={status===s} onClick={()=>change(setStatus)(status===s?'':s)} className={`${panel} min-h-20 p-3 text-start hover:border-accent aria-pressed:border-accent aria-pressed:bg-soft`}><span className="text-sm text-muted">{stageLabel(s,t)}</span><b className="block text-xl tabular-nums">{items.filter(i=>stage(i)===s).length}</b></button>)}
    </div></>}
    <div className="grid gap-3 rounded-lg border border-line bg-canvas p-3 sm:grid-cols-2 xl:grid-cols-4">
      <label className="min-w-0 text-sm font-bold">{t('بحث في الأفكار','Search ideas')}<input type="search" className={inputClass} value={search} onChange={e=>change(setSearch)(e.target.value)}/></label>
      <Picker label={t('حالة التقييم','Evaluation status')} value={status} change={change(setStatus)} options={[[ '',all],...statuses.map((s):[string,string]=>[s,stageLabel(s,t)])]}/>
      {departments.length>0&&<Picker label={t('القسم','Department')} value={department} change={change(setDepartment)} options={[[ '',all],...departments.map((d):[string,string]=>[d,d])]}/>}
      {challenges.length>0&&<Picker label={t('التحدي','Challenge')} value={challenge} change={change(setChallenge)} options={[[ '',all],...challenges]}/>}
      {items.some(i=>i.createdAt)&&<>{([[t('تقديم من','Submitted from'),from,setFrom],[t('تقديم إلى','Submitted through'),to,setTo]] as const).map(([label,value,setter])=><label key={label} className="min-w-0 text-sm font-bold">{label}<input type="date" className={inputClass} value={value} onChange={e=>change(setter)(e.target.value)}/></label>)}</>}
      <Picker label={t('الترتيب','Sort by')} value={order} change={change(setOrder)} options={[[ 'new',t('الأحدث أولًا','Newest first')],['old',t('الأقدم أولًا','Oldest first')],['title',t('العنوان','Title')],['score',t('أعلى درجة','Highest score')]]}/>
    </div>
    <p role="status" className="text-sm text-muted">{t('النتائج المطابقة:','Matching results:')} <bdi>{visible.length}</bdi></p>
    {!visible.length?<Notice title={t('لا توجد نتائج','No matching ideas')}>{items.length?t('جرّب تعديل البحث أو المرشحات.','Try adjusting your search or filters.'):t('لا توجد أفكار متاحة في هذا العرض حاليًا.','No ideas are available in this view yet.')}</Notice>:
      <ul className="divide-y divide-line rounded-lg border border-line">{visible.slice((currentPage-1)*8,currentPage*8).map(i=><li key={i.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="min-w-0 flex-1 basis-64"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold wrap-anywhere" dir="auto">{i.title}</h3><IdeaBadge stage={stage(i)} t={t}/>{preview&&<span className="text-xs font-bold text-muted">{sample}</span>}</div>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">{meta(i).map(([label,value])=><div key={label} className="min-w-0 wrap-anywhere"><dt className="inline font-semibold">{label}: </dt><dd className="inline"><bdi>{value}</bdi></dd></div>)}</dl>
        </div>
        <button type="button" className={outline} id={`${listId}-${i.id}`} onClick={()=>open(i.id)}>{t('عرض الفكرة','Open idea')}<span className="sr-only"> · {i.title}</span></button>
      </li>)}</ul>}
    {totalPages>1&&<nav aria-label={t('صفحات الأفكار المحمّلة','Pages of loaded ideas')} className="flex flex-wrap items-center gap-2">
      <button type="button" className={`${outline} disabled:opacity-60`} disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}>{t('السابق','Previous')}</button><span className="text-sm tabular-nums"><bdi>{currentPage} / {totalPages}</bdi></span><button type="button" className={`${outline} disabled:opacity-60`} disabled={currentPage===totalPages} onClick={()=>setPage(currentPage+1)}>{t('التالي','Next')}</button>
    </nav>}
    {audience!=='employee'&&mode==='evaluations'&&(preview?<SampleScoring t={t}/>:<Notice title={t('حدود التقييم','Evaluation limits')}>{t('لا توجد حالة محفوظة للتقييم الجاري، أو طلبات تحسين، أو درجات RICE وICE.','There is no saved in-progress state, improvement request, or RICE/ICE scoring.')}</Notice>)}
  </div>
}
