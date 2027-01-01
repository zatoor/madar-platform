import { useState, type ReactNode } from 'react'
import { DeliveryMetrics, deliveryTile } from './MadarDelivery'
import { formatDate, Notice } from './MadarInstitutionPages'
import { outline } from './MadarInstitutionUI'
import { inputClass } from './MadarSignIn'
import { financial, isCompleted, rewardCandidate, summarize, type SampleOutcomes } from './madar-outcomes'
import type { IdeaRow } from './MadarIdeaWorkflow'
import { ui, type UiLanguage } from './madar-workspace-model'

type Text=(ar:string,en:string)=>string
type Option=[key:string,label:string]
type Dept={id:string;name:string}
type Campaign={id:string;title:string;departmentId?:string;open:boolean}
type Mode='reports'|'finance'|'department-performance'|'history'|'hr'
const section='space-y-3 rounded-xl border border-line bg-panel p-4 sm:p-5'
const unknownDept='unresolved'
const dayOf=(value?:string|null)=>value?.slice(0,10)??''
const chartTile=`${deliveryTile} space-y-3`
const moneyFormat=(language:UiLanguage)=>(value:number|null)=>value===null?'—':new Intl.NumberFormat(language,{style:'currency',currency:'JOD'}).format(value)
const pctFormat=(language:UiLanguage)=>(value:number|null)=>value===null?'—':new Intl.NumberFormat(language,{style:'percent',maximumFractionDigits:2}).format(value/100)
function Pick({label,value,options,onChange}:{label:string;value:string;options:Option[];onChange:(v:string)=>void}){
  return <label className="min-w-0 text-sm font-semibold">{label}<select className={inputClass} value={value} onChange={e=>onChange(e.target.value)}>{options.map(([key,text])=><option key={key} value={key}>{text}</option>)}</select></label>
}
function Table({label,columns,rows}:{label:string;columns:string[];rows:{id:string;cells:ReactNode[]}[]}){
  return <div className="overflow-x-auto rounded-lg border border-line focus-visible:outline-2" role="region" aria-label={label} tabIndex={0}><table className="w-full border-collapse text-start text-sm">
    <thead className="bg-soft"><tr>{columns.map(c=><th key={c} scope="col" className="px-3 py-3 text-start align-top">{c}</th>)}</tr></thead>
    <tbody className="divide-y divide-line">{rows.map(row=><tr key={row.id} className="align-top">{row.cells.map((cell,i)=>i===0?<th scope="row" className="min-w-32 px-3 py-3 text-start font-semibold wrap-anywhere" key={i}>{cell}</th>:<td key={i} className="px-3 py-3 tabular-nums"><bdi>{cell}</bdi></td>)}</tr>)}</tbody>
  </table></div>
}
function Bars({title,caption,rows,format}:{title:string;caption?:string;rows:{id:string;label:string;values:{label:string;value:number|null;kind?:'positive'|'warning'}[]}[];format?:(n:number|null)=>string}){
  const values=rows.flatMap(r=>r.values.flatMap(v=>v.value===null?[]:[v.value]))
  const maximum=Math.max(0,...values)
  const minimum=Math.min(0,...values)
  const span=maximum-minimum||1
  const print=(n:number|null)=>format?format(n):n===null?'—':String(n)
  return <figure className={`${chartTile} madar-night:bg-inset`}><figcaption className="font-bold">{title}{caption&&<span className="mt-1 block text-sm font-normal leading-6 text-muted">{caption}</span>}</figcaption>
    <ul className="space-y-3">{rows.map(row=><li key={row.id} className="space-y-1"><p className="text-sm font-semibold wrap-anywhere"><bdi>{row.label}</bdi></p>{row.values.map(v=><div key={v.label}>
      <div className="flex flex-wrap justify-between gap-x-3 text-sm text-muted"><span>{v.label}</span><bdi className="tabular-nums font-semibold">{print(v.value)}</bdi></div>
      <svg aria-hidden="true" viewBox="0 0 100 6" preserveAspectRatio="none" className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-line madar-night:bg-chart-track">
        {v.value!==null&&<rect x={(Math.min(0,v.value)-minimum)/span*100} y="0" width={Math.abs(v.value)/span*100} height="6" className={v.kind==='warning'?'fill-warning madar-night:fill-chart-loss':v.kind==='positive'?'fill-positive madar-night:fill-chart-gain':'fill-accent madar-night:fill-chart-cost'}/>}
        {minimum<0&&maximum>0&&<line x1={-minimum/span*100} x2={-minimum/span*100} y1="0" y2="6" className="stroke-ink" strokeWidth=".55"/>}
      </svg>
    </div>)}</li>)}</ul>
  </figure>
}
function roiLabel(value:number|null,t:Text){
  return value===null?t('غير متاح','Unavailable'):value>0?t('موجب','Positive'):value<0?t('سالب','Negative'):t('تعادل','Break-even')
}
function financeStatus(row:IdeaRow,t:Text){
  if(!isCompleted(row))return t('لم يُسجّل الاكتمال','Completion not recorded')
  const {cost,savings}=financial(row)
  if(cost===null&&savings===null)return t('لا توجد مبالغ فعلية','No actual amounts recorded')
  if(cost===null)return t('تكلفة التنفيذ مفقودة','Implementation cost missing')
  if(savings===null)return t('الوفورات الفعلية مفقودة','Actual savings missing')
  if(cost===0)return t('مكتمل ماليًا · تكلفة صفرية','Complete amounts · zero cost')
  return t('مكتمل ماليًا','Complete actual amounts')
}
function ideaStatus(row:IdeaRow,t:Text){
  return isCompleted(row)?t('مكتملة','Completed'):row.decision==='approved'?t('معتمدة دون تسجيل الاكتمال','Approved, completion not recorded'):row.decision==='declined'?t('مرفوضة','Rejected'):row.score!=null?t('بانتظار القرار','Awaiting decision'):t('بانتظار التقييم','Pending evaluation')
}
function recognitionStatus(row:IdeaRow,t:Text){
  return row.rewardApproved?t('اعتماد مسجّل','Approval recorded'):rewardCandidate(row)?t('بانتظار مراجعة الموارد البشرية','Awaiting HR review'):t('لا يوجد اعتماد مسجّل','No recorded approval')
}
const empty=(text:string)=><p className={`${deliveryTile} text-sm leading-6 text-muted`} role="status">{text}</p>
const financeTypes=[
  ['paired','المبلغان مسجّلان','Both amounts recorded'],
  ['incomplete','مبالغ ناقصة','Incomplete amounts'],
  ['missing-cost','تكلفة مفقودة','Missing cost'],
  ['missing-savings','وفورات مفقودة','Missing savings'],
  ['zero','تكلفة صفرية','Zero cost'],
  ['positive','عائد موجب','Positive ROI'],
  ['negative','عائد سالب','Negative ROI'],
] as const
function matchesFinancial(row:IdeaRow,type:string){
  const {cost,savings,net,roi}=financial(row)
  if(!type)return true
  if(!isCompleted(row))return false
  switch(type){
    case 'paired':return net!==null
    case 'incomplete':return net===null
    case 'missing-cost':return cost===null
    case 'missing-savings':return savings===null
    case 'zero':return cost===0
    case 'positive':return roi!==null&&roi>0
    case 'negative':return roi!==null&&roi<0
    default:return true
  }
}
function Quality({stats,t}:{stats:ReturnType<typeof summarize>;t:Text}){
  return <Notice title={t('جودة البيانات المالية','Financial data quality')}>
    <span>{t('السجلات المكتملة ذات المبلغين','Completed records with both amounts')}: <bdi>{stats.paired}/{stats.completed}</bdi> · {t('سجلات مكتملة بمبالغ ناقصة','Completed with incomplete amounts')}: <bdi>{stats.incomplete}</bdi> · {t('بلا أي مبلغ','Neither amount recorded')}: <bdi>{stats.noAmounts}</bdi> · {t('تكلفة مفقودة','Missing cost')}: <bdi>{stats.completed-stats.costCount}</bdi> · {t('وفورات مفقودة','Missing savings')}: <bdi>{stats.completed-stats.savingsCount}</bdi> · {t('تكلفة صفرية','Zero cost')}: <bdi>{stats.zeroCost}</bdi> · {t('لا تدعم حساب العائد','Cannot support ROI')}: <bdi>{stats.completed-stats.roiCount}</bdi></span>
  </Notice>
}
function FinancialSummary({rows,language,t}:{rows:IdeaRow[];language:UiLanguage;t:Text}){
  const stats=summarize(rows),money=moneyFormat(language),pct=pctFormat(language)
  return <div className="space-y-3">
    <DeliveryMetrics items={[[t('تكلفة التنفيذ الفعلية','Actual implementation cost'),money(stats.cost),'neutral'],[t('الوفورات الفعلية المسجّلة','Recorded actual savings'),money(stats.savings),'positive'],[t('صافي المنفعة المسجّل','Recorded net savings / benefit'),money(stats.net),stats.net!==null&&stats.net<0?'negative':'calculated'],[t('العائد الفعلي المحسوب للسجلات المؤهلة','Calculated actual ROI · eligible records'),pct(stats.roi),stats.roi!==null&&stats.roi<0?'negative':'calculated']]}/>
    <p className="text-sm leading-6 text-muted">{t('التكلفة والوفورات تجمعان المبالغ المسجّلة كلًّا على حدة. صافي المنفعة يطرح التكلفة من الوفورات فقط للسجلات ذات المبلغين؛ لذلك قد لا يساوي الفرق بين إجمالي البطاقتين.','Cost and savings each total the recorded amounts. Net benefit subtracts cost from savings only for records with both amounts, so it may differ from the difference between the two headline totals.')}</p>
    <p className="text-sm leading-6 text-muted">{t('العائد = (الوفورات − التكلفة) ÷ التكلفة × ١٠٠. تُستبعد السجلات ناقصة المبالغ والتكلفة الصفرية. يُحسب العائد الإجمالي من مجموع مدخلات السجلات المؤهلة، وليس من متوسط نسبها.','ROI = (savings − cost) ÷ cost × 100. Missing amounts and zero costs are excluded. Aggregate ROI uses the sum of eligible inputs, not an average of percentages.')}</p>
    <p className="text-sm font-semibold">{t('مدخلات العائد','ROI inputs')} · {t('التكلفة','Cost')} <bdi>{money(stats.roiCost)}</bdi> · {t('الوفورات','Savings')} <bdi>{money(stats.roiSavings)}</bdi> · <bdi>{stats.roiCount}/{stats.completed}</bdi> {t('سجل مكتمل','completed records')} · {roiLabel(stats.roi,t)}</p>
    <Quality stats={stats} t={t}/>
  </div>
}

export function Outcomes({mode,ideas,departments,challenges,language,timezone='UTC',preview,sample,peopleCount=0,openIdea}:{mode:Mode;ideas:IdeaRow[];departments:Dept[];challenges:Campaign[];language:UiLanguage;timezone?:string;preview:boolean;sample?:SampleOutcomes;peopleCount?:number;openIdea?:(id:string)=>void}){
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const money=moneyFormat(language),pct=pctFormat(language)
  const [report,setReport]=useState('summary')
  const [filters,setFilters]=useState({from:'',to:'',department:'',challenge:'',status:'',financial:'',author:'',query:''})
  const [order,setOrder]=useState('name')
  const [financeOrder,setFinanceOrder]=useState('recent')
  const [page,setPage]=useState(0)
  const [departmentDetail,setDepartmentDetail]=useState('')
  const k=(key:keyof typeof filters,v:string)=>{setFilters(old=>({...old,[key]:v}));setDepartmentDetail('');setPage(0)}
  const hr=mode==='hr',personal=mode==='history',financialView=mode==='finance'||mode==='reports'&&report==='finance'
  const departmentsView=mode==='department-performance'||mode==='reports'&&report==='departments'
  const summary=mode==='reports'&&report==='summary'
  const activity=mode==='reports'&&report==='activity'
  const participation=mode==='reports'&&report==='participation'||hr
  const safeSample=preview?sample:undefined
  const source=hr?ideas.filter(isCompleted):financialView?ideas.filter(row=>row.decision==='approved'):ideas
  const departmentNames=new Map(departments.map(d=>[d.id,d.name]))
  const departmentKey=(row:IdeaRow)=>row.departmentId&&departmentNames.has(row.departmentId)?row.departmentId:unknownDept
  const noDept=t('القسم غير محدد أو غير متاح','Department unassigned or unavailable')
  const departmentsOptions:Option[]=departments.map(d=>[d.id,d.name])
  if(source.some(r=>departmentKey(r)===unknownDept))departmentsOptions.push([unknownDept,noDept])
  const authors=new Map(safeSample?.contributors.map(person=>[person.id,person.name]))
  const authorOf=(row:IdeaRow)=>safeSample?.records[row.id]?.author??''
  const invalid=filters.from!==''&&filters.to!==''&&filters.from>filters.to
  const rows=invalid?[]:source.filter(row=>{
    const date=dayOf(row.createdAt)
    const status=isCompleted(row)?'completed':row.decision??'pending'
    return (!filters.from||date&&date>=filters.from)&&(!filters.to||date&&date<=filters.to)&&
      (!filters.department||departmentKey(row)===filters.department)&&(!filters.challenge||row.challengeId===filters.challenge)&&
      (!filters.status||filters.status===status||(!financialView&&filters.status==='approved'&&status==='completed'))&&matchesFinancial(row,filters.financial)&&
      (!filters.author||authorOf(row)===filters.author)&&row.title.toLocaleLowerCase().includes(filters.query.trim().toLocaleLowerCase())
  })
  const stats=summarize(rows)
  const totalAuthor=(items:IdeaRow[])=>new Set(items.map(authorOf).filter(id=>authors.has(id))).size
  const challengeSnapshot=challenges.filter(c=>(!filters.department||filters.department===c.departmentId||filters.department===unknownDept&&!departmentNames.has(c.departmentId??''))&&(!filters.challenge||c.id===filters.challenge))
  const months=new Map<string,{submitted:number;approved:number;rejected:number}>()
  for(const row of rows){
    for(const [date,kind] of [[row.createdAt,'submitted'],[row.decidedAt,row.decision==='approved'?'approved':'rejected']] as const){
      if(!date||(kind==='rejected'&&row.decision!=='declined'))continue
      const month=date.slice(0,7)
      if(!/^\d{4}-\d{2}$/.test(month))continue
      const value=months.get(month)??{submitted:0,approved:0,rejected:0};value[kind]++;months.set(month,value)
    }
  }
  const monthLabel=(month:string)=>new Intl.DateTimeFormat(language,{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`))
  const countLabel=t('الأفكار المقدّمة','Ideas submitted'),approvedLabel=t('الأفكار المعتمدة','Approved ideas'),doneLabel=t('المبادرات المكتملة','Completed initiatives')
  const costLabel=t('التكلفة الفعلية','Actual cost'),savingsLabel=t('الوفورات الفعلية','Actual savings'),netLabel=t('صافي المنفعة','Net benefit')
  const series=(f:{cost:number|null;savings:number|null;net:number|null})=>[{label:costLabel,value:f.cost},{label:savingsLabel,value:f.savings,kind:'positive' as const},{label:netLabel,value:f.net,kind:f.net!==null&&f.net<0?'warning' as const:'positive' as const}]
  const groups=departmentsOptions.filter(([id])=>!filters.department||filters.department===id).map(([id,name])=>({id,name,rows:rows.filter(r=>departmentKey(r)===id)})).map(group=>({...group,...summarize(group.rows)}))
    .sort((a,b)=>order==='submitted'?b.submitted-a.submitted||a.name.localeCompare(b.name,language):order==='completed'?b.completed-a.completed||a.name.localeCompare(b.name,language):a.name.localeCompare(b.name,language))
  const selectedDept=groups.find(group=>group.id===departmentDetail)
  const ordered=[...rows].sort((a,b)=>financeOrder==='name'?a.title.localeCompare(b.title,language):financeOrder==='benefit'?(financial(b).net??-Infinity)-(financial(a).net??-Infinity)||a.title.localeCompare(b.title,language):(b.createdAt??'').localeCompare(a.createdAt??''))
  const clamped=Math.min(page,Math.max(0,Math.ceil(ordered.length/10)-1)),pageRows=ordered.slice(clamped*10,clamped*10+10)
  const date=(value?:string|null)=>value?<time dateTime={value}>{formatDate(value,language,timezone)}</time>:'—'
  const financeMonths=new Map<string,IdeaRow[]>()
  if(safeSample&&financialView)for(const row of rows){const month=safeSample.records[row.id]?.completedAt?.slice(0,7);if(month)financeMonths.set(month,[...(financeMonths.get(month)??[]),row])}
  const recognition=rows.filter(row=>isCompleted(row)&&row.rewardApproved).length
  const chartInitiatives=ordered.filter(row=>financial(row).net!==null).slice(0,5)
  return <div className="space-y-5">
    <div className="border-s-4 border-accent bg-canvas p-4">
      <p className="text-xs font-bold text-accent">{preview?t('بيانات وحسابات افتراضية','SAMPLE DATA · SAMPLE CALCULATIONS'):t('نطاق مساحة العمل','WORKSPACE SCOPE')}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{preview?t('هذا التقرير يستخدم سجلات المؤسسة الافتراضية المحددة فقط.','This report uses only the selected sample institution’s records.'):t('تُحسب النتائج من السجلات المتاحة لدورك في هذه المساحة (حتى ١٠٠ سجل لكل مصدر)، وليست إحصاءات كاملة للمؤسسة.','Calculated from records returned for your workspace role (up to 100 per source), not complete institution-wide statistics.')}</p>
    </div>
    {mode==='reports'&&<Pick label={t('نوع التقرير','Report type')} value={report} onChange={value=>{setReport(value);setFilters({from:'',to:'',department:'',challenge:'',status:'',financial:'',author:'',query:''});setPage(0);setDepartmentDetail('')}} options={[
      ['summary',t('الملخص التنفيذي','Executive summary')],['activity',t('نشاط الابتكار','Innovation activity')],['finance',t('الأثر المالي','Financial impact')],['departments',t('أداء الأقسام','Department performance')],['participation',t('مشاركة الموظفين','Employee participation')],
    ]}/>}
    {(!participation||safeSample)&&<div className={`${section} print:hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{t('تصفية السجلات','Filter records')}</h2><button className={outline} type="button" onClick={()=>{setFilters({from:'',to:'',department:'',challenge:'',status:'',financial:'',author:'',query:''});setDepartmentDetail('');setPage(0)}}>{t('مسح عوامل التصفية','Clear filters')}</button></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {!hr&&<><label className="min-w-0 text-sm font-semibold">{t('تقديم الفكرة من (UTC)','Submitted from (UTC)')}<input className={inputClass} type="date" value={filters.from} onChange={e=>k('from',e.target.value)}/></label>
        <label className="min-w-0 text-sm font-semibold">{t('تقديم الفكرة إلى (UTC)','Submitted through (UTC)')}<input className={inputClass} type="date" value={filters.to} onChange={e=>k('to',e.target.value)}/></label></>}
        {!hr&&!personal&&departmentsOptions.length>0&&<Pick label={t('القسم','Department')} value={filters.department} onChange={v=>k('department',v)} options={ [['',t('جميع الأقسام','All departments')],...departmentsOptions] }/>}
        {!hr&&challenges.length>0&&<Pick label={t('التحدي','Challenge')} value={filters.challenge} onChange={v=>k('challenge',v)} options={ [['',t('جميع التحديات','All challenges')],...challenges.map((c):Option=>[c.id,c.title])] }/>}
        {!hr&&<Pick label={t('حالة المبادرة','Initiative status')} value={filters.status} onChange={v=>k('status',v)} options={[['',t('جميع الحالات','All statuses')],['approved',financialView?t('معتمدة دون تسجيل الاكتمال','Approved, completion not recorded'):approvedLabel],['completed',doneLabel],...(!financialView?[['declined',t('مرفوضة','Rejected')],['pending',t('بلا قرار','No decision')]] as Option[]:[])]}/>}
        {financialView&&<Pick label={t('حالة البيانات المالية','Financial outcome status')} value={filters.financial} onChange={v=>k('financial',v)} options={[['',t('جميع النتائج','All financial outcomes')],...financeTypes.map(([key,ar,en]):Option=>[key,t(ar,en)])]}/>}
        {safeSample&&!personal&&<Pick label={t('موظف افتراضي','Sample employee')} value={filters.author} onChange={v=>k('author',v)} options={[['',t('جميع الموظفين الافتراضيين','All sample employees')],...Array.from(authors.entries())]}/>}
        {(personal||financialView)&&<label className="min-w-0 text-sm font-semibold">{t('بحث بعنوان الفكرة','Search idea title')}<input className={inputClass} type="search" value={filters.query} onChange={e=>k('query',e.target.value)}/></label>}
      </div>
      {invalid?<p role="alert" className="text-sm text-warning">{t('يجب ألا يسبق تاريخ النهاية تاريخ البداية.','The end date cannot be earlier than the start date.')}</p>:<p role="status" className="text-sm text-muted">{t('السجلات المطابقة','Matching records')}: <bdi>{rows.length}</bdi></p>}
    </div>}
    {Object.values(filters).some(Boolean)&&<p className="text-sm text-muted">{t('يعرض التقرير نتائج عوامل التصفية المحددة؛ التواريخ تصف مجموعة الأفكار حسب تاريخ تقديمها.','This report reflects the selected filters; date filters select an idea submission cohort.')} <bdi>{[filters.from,filters.to].filter(Boolean).join(' → ')}</bdi></p>}
    {(summary||activity||personal)&&<section className={section}>
      <h2 className="font-bold">{personal?t('مشاركتي في الابتكار','My innovation participation'):t('نشاط الابتكار','Innovation activity')}</h2>
      <DeliveryMetrics items={[[countLabel,stats.submitted],[approvedLabel,stats.approved],[t('أفكار مرفوضة','Rejected ideas'),stats.rejected],[doneLabel,stats.completed],[t('لم يُسجّل الاكتمال','Completion not recorded'),stats.awaiting],...(personal?[[t('اعتمادات المكافآت','Recorded reward approvals'),recognition]] as [string,number][]:[[t('تحديات نشطة الآن','Currently active challenges'),challengeSnapshot.filter(c=>c.open).length],[t('تحديات في النطاق','Challenges in scope'),challengeSnapshot.length],[t('موظفون مشاركون','Employee participants'),safeSample?totalAuthor(rows):'—']] as [string,string|number][])]}/>
      {!personal&&<p className="text-sm leading-6 text-muted">{t('عدد التحديات لقطة حالية حسب القسم والتحدي فقط، ولا يتأثر بمرشحات الأفكار. يُحتسب الاكتمال من الأفكار المعتمدة فقط.','Challenge counts are a current snapshot filtered only by department and challenge. Completion counts include approved ideas only.')}{!safeSample&&<> {t('لا يمكن استنتاج مشاركة الموظفين من دليل الحسابات.','Employee participation cannot be inferred from directory accounts.')}</>}</p>}
      {months.size>0?<Bars title={t('النشاط حسب شهر الحدث (UTC)','Activity by event month (UTC)')} caption={t('آخر ستة أشهر لديها سجلات مطابقة، حسب تاريخ التقديم أو القرار؛ لا يتوفر تاريخ اكتمال فعلي.','Up to six most recent months with matching events, using saved submission or decision dates; live completion dates are unavailable.')} rows={[...months].sort(([a],[b])=>a.localeCompare(b)).slice(-6).map(([id,value])=>({id,label:monthLabel(id),values:[{label:countLabel,value:value.submitted},{label:t('قرارات الاعتماد','Approval decisions'),value:value.approved,kind:'positive'},{label:t('قرارات الرفض','Rejections'),value:value.rejected,kind:'warning'}]}))}/>:empty(t('لا توجد أحداث مؤرخة مطابقة.','No matching dated events.'))}
    </section>}
    {(financialView||summary)&&<section className={section}><h2 className="font-bold">{t('النتائج المالية الفعلية · دينار أردني','Actual financial outcomes · JOD')}</h2>
      <FinancialSummary rows={rows} language={language} t={t}/>
      <Bars title={t('توزيع العائد على المبادرات المكتملة','ROI distribution across completed initiatives')} rows={[{id:'roi',label:t('عدد المبادرات','Initiative count'),values:[{label:t('عائد موجب','Positive ROI'),value:rows.filter(r=>matchesFinancial(r,'positive')).length,kind:'positive'},{label:t('عائد سالب','Negative ROI'),value:rows.filter(r=>matchesFinancial(r,'negative')).length,kind:'warning'},{label:t('تعادل','Break-even'),value:rows.filter(r=>financial(r).roi===0).length},{label:t('عائد غير متاح','ROI unavailable'),value:stats.completed-stats.roiCount}]}]}/>
      <p className="text-sm leading-6 text-muted">{t('لا تتوفر وفورات متوقعة. لا يمكن بناء اتجاه مالي فعلي دون تواريخ اكتمال أو قيود مالية مؤرخة.','Expected savings are not stored. A live financial trend is unavailable without completion dates or dated financial entries.')}</p>
      {financeMonths.size>0&&<Bars title={t('اتجاه مالي افتراضي حسب شهر الاكتمال','Sample financial trend by completion month')} format={money} rows={[...financeMonths].sort(([a],[b])=>a.localeCompare(b)).map(([id,list])=>({id,label:monthLabel(id),values:series(summarize(list))}))}/>}
      {financialView&&chartInitiatives.length>0&&<Bars title={t('مقارنة المبادرات ذات المبلغين','Initiative comparison · both amounts recorded')} caption={t('أول خمس مبادرات مؤهلة بترتيب الجدول الحالي، على مقياس موحد يبدأ من الصفر.','First five comparable initiatives in the current table order, on a shared zero-based scale.')} format={money} rows={chartInitiatives.map(row=>({id:row.id,label:row.title,values:series(financial(row))}))}/>}
    </section>}
    {(departmentsView||summary)&&<section className={section}>
      <h2 className="font-bold">{t('مساهمة الأقسام','Department contribution')}</h2>
      <p className="text-sm leading-6 text-muted">{t('التجميع حسب القسم المسؤول الظاهر في السجلات، وليس حسب قسم الموظف. لا تعني الأعداد أو الوفورات ترتيبًا للأداء؛ تختلف التغطية بين الأقسام.','Grouped by the initiative’s returned owning department, not the employee’s department. Counts and savings are not a performance ranking; data coverage can vary by department.')}</p>
      {groups.length>0?<><div className="grid gap-3 sm:grid-cols-2">
        <Pick label={t('ترتيب الأقسام','Sort departments')} value={order} onChange={setOrder} options={[['name',t('اسم القسم','Department name')],['submitted',t('عدد الأفكار','Ideas submitted')],['completed',t('عدد المكتمل','Completed initiatives')]]}/>
        <Pick label={t('تفاصيل القسم','Department detail')} value={departmentDetail} onChange={setDepartmentDetail} options={[['',t('اختر قسمًا للمراجعة','Choose a department')],...groups.map((g):Option=>[g.id,g.name])]}/>
      </div>
      <Table label={t('جدول مساهمة الأقسام','Department contribution table')} columns={[t('القسم','Department'),countLabel,approvedLabel,doneLabel,costLabel,savingsLabel,netLabel,t('المبلغان مسجّلان','Paired records'),t('المشاركون','Participants')]} rows={groups.map(g=>({id:g.id,cells:[g.name,g.submitted,g.approved,g.completed,money(g.cost),money(g.savings),money(g.net),`${g.paired}/${g.completed}`,safeSample?totalAuthor(g.rows):'—']}))}/>
      {selectedDept&&<div className={deliveryTile}><h3 className="font-bold wrap-anywhere">{selectedDept.name}</h3><p className="text-sm text-muted">{t('المبادرات المعتمدة المطابقة في هذا القسم','Matching approved initiatives in this department')}</p><ul className="mt-2 space-y-1 text-sm">{selectedDept.rows.filter(row=>row.decision==='approved').map(row=><li key={row.id}><bdi>{row.title}</bdi> · {ideaStatus(row,t)}</li>)}</ul>{!selectedDept.approved&&<p className="mt-2 text-sm text-muted">{t('لا توجد مبادرات معتمدة مطابقة.','No matching approved initiatives.')}</p>}</div>}
      <div className="grid gap-3 xl:grid-cols-2">
        <Bars title={t('الأفكار والاكتمال حسب القسم','Submissions and completions by department')} caption={t('أول ستة أقسام حسب الترتيب المحدد.','First six departments in the selected order.')} rows={groups.slice(0,6).map(g=>({id:g.id,label:g.name,values:[{label:countLabel,value:g.submitted},{label:doneLabel,value:g.completed,kind:'positive'}]}))}/>
        <Bars title={t('المبالغ الفعلية حسب القسم','Recorded financial outcomes by department')} caption={t('أول ستة أقسام؛ الشرطة تعني عدم توفر مبلغ قابل للعرض.','First six departments; a dash means no reportable amount.')} format={money} rows={groups.slice(0,6).map(g=>({id:g.id,label:g.name,values:series(g)}))}/>
      </div></>:empty(t('لا توجد أقسام متاحة للمقارنة.','No departments are available to compare.'))}
    </section>}
    {(personal||financialView)&&<section className={section}>
      <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="font-bold">{personal?t('السجل الشخصي','Personal innovation history'):t('المبادرات والأفكار الأصلية المعتمدة','Initiatives and original approved ideas')}</h2>
      {financialView&&<Pick label={t('ترتيب المبادرات','Sort initiatives')} value={financeOrder} onChange={v=>{setFinanceOrder(v);setPage(0)}} options={[['recent',t('الأحدث تقديمًا','Recently submitted')],['name',t('العنوان','Title')],['benefit',t('صافي المنفعة المسجّل','Recorded net benefit')]]}/>}</div>
      {pageRows.length?<Table label={personal?t('السجل الشخصي','Personal innovation history'):t('سجل النتائج المالية','Financial outcomes ledger')} columns={personal?
        [t('الفكرة','Idea'),t('تاريخ التقديم','Submitted'),t('الحالة','Status'),t('التقدير','Recognition'),t('تاريخ الاعتماد','Reward approval date')]:
        [t('الفكرة المعتمدة','Approved idea'),t('القسم','Department'),t('حالة التنفيذ','Delivery status'),t('تاريخ الاكتمال','Completed on'),costLabel,savingsLabel,netLabel,t('العائد الفعلي','Actual ROI'),t('جودة البيانات','Data quality')]} rows={pageRows.map(row=>{
          const f=financial(row)
          const title=openIdea?<button className="min-h-11 text-start text-accent underline underline-offset-4" type="button" onClick={()=>openIdea(row.id)}><bdi>{row.title}</bdi></button>:row.title
          return {id:row.id,cells:personal?[title,date(row.createdAt),ideaStatus(row,t),recognitionStatus(row,t),row.rewardApproved?date(row.rewardApprovedAt):'—']:[title,row.department??noDept,ideaStatus(row,t),date(safeSample?.records[row.id]?.completedAt),money(f.cost),money(f.savings),money(f.net),`${pct(f.roi)} · ${roiLabel(f.roi,t)}`,financeStatus(row,t)]}
        })}/>:empty(t('لا توجد سجلات مطابقة.','No matching records.'))}
      {ordered.length>10&&<div className="flex flex-wrap items-center gap-2 print:hidden"><button className={outline} disabled={clamped===0} onClick={()=>setPage(clamped-1)} type="button">{t('السابق','Previous')}</button><p role="status" className="text-sm">{clamped+1} / {Math.ceil(ordered.length/10)}</p><button className={outline} disabled={(clamped+1)*10>=ordered.length} onClick={()=>setPage(clamped+1)} type="button">{t('التالي','Next')}</button></div>}
    </section>}
    {participation&&<section className={section}><h2 className="font-bold">{t('مشاركة الموظفين','Employee participation')}</h2>
      {hr&&<DeliveryMetrics items={[[t('حسابات الدليل المعروضة','Directory accounts shown'),peopleCount],[doneLabel,stats.completed],[t('اعتمادات مسجّلة','Recorded reward approvals'),recognition],[t('بانتظار مراجعة المكافأة','Awaiting reward review'),rows.filter(r=>!r.rewardApproved&&rewardCandidate(r)).length]]}/>}
      {!hr&&<DeliveryMetrics items={[[countLabel,stats.submitted],[approvedLabel,stats.approved],[doneLabel,stats.completed],[t('موظفون مشاركون','Employee participants'),safeSample?totalAuthor(rows):'—']]}/>}
      {safeSample?<Table label={t('مشاركة الموظفين الافتراضية','Sample employee participation')} columns={[t('موظف افتراضي','Sample employee'),hr?doneLabel:countLabel,...(hr?[]:[approvedLabel,doneLabel]),t('اعتمادات المكافآت','Recorded reward approvals')]} rows={safeSample.contributors.filter(p=>!filters.author||p.id===filters.author).map(person=>{const assigned=rows.filter(row=>authorOf(row)===person.id),s=summarize(assigned);return {id:person.id,cells:[person.name,hr?s.completed:s.submitted,...(hr?[]:[s.approved,s.completed]),assigned.filter(r=>isCompleted(r)&&r.rewardApproved).length]}})}/>:<Notice title={t('مشاركة الموظفين غير متاحة مؤسسيًا','Institution-wide participation unavailable')}>{t('لا تُرجع المساحة روابط بين الموظفين والمساهمات أو مقامًا لحساب نسبة المشاركة. حسابات الدليل ليست مقياسًا للمشاركة.','The workspace does not return employee-to-submission links or a participation denominator. Directory accounts are not participation counts.')}</Notice>}
    </section>}
  </div>
}

export function Recognition({ideas,language,timezone,preview,audience,reviewAction}:{ideas:IdeaRow[];language:UiLanguage;timezone?:string;preview:boolean;audience:'review'|'approved'|'history';reviewAction?:(row:IdeaRow)=>ReactNode}){
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const money=moneyFormat(language)
  const [query,setQuery]=useState('')
  const eligible=ideas.filter(row=>isCompleted(row)&&(row.rewardApproved||rewardCandidate(row)))
  const approved=eligible.filter(row=>row.rewardApproved).sort((a,b)=>(b.rewardApprovedAt??'').localeCompare(a.rewardApprovedAt??''))
  const pending=eligible.filter(row=>!row.rewardApproved)
  const records=(audience==='review'?pending:audience==='approved'?approved:[...approved,...pending]).filter(row=>row.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  return <div className="space-y-4">
    <Notice icon="trophy" title={preview?t('تقدير افتراضي','Sample recognition'):t('اعتمادات مرتبطة بالمبادرات المكتملة','Recognition linked to completed initiatives')}>{t('المراجعة تعتمد على النتائج الفعلية المسجّلة. الاعتماد لا يؤكد الدفع. لا توفر هذه المساحة مبالغ للمكافآت أو أرصدة أو نقاطًا.','Review uses recorded actual outcomes. Approval does not confirm a payment. Reward amounts, balances, and points are not provided.')}</Notice>
    <DeliveryMetrics items={[[t('اعتمادات مسجّلة','Recorded reward approvals'),approved.length],[t('بانتظار مراجعة الموارد البشرية','Awaiting HR review'),pending.length]]}/>
    <label className="block text-sm font-semibold">{t('بحث بعنوان المبادرة','Search initiative title')}<input className={inputClass} type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    {records.length?<ul className="grid gap-3 xl:grid-cols-2">{records.map(row=><li key={row.id} className={`${deliveryTile} space-y-2`}>
      <h2 className="font-bold wrap-anywhere"><bdi>{row.title}</bdi></h2><p className="text-sm font-semibold text-accent">{recognitionStatus(row,t)}</p>
      <p className="text-sm leading-6 text-muted">{t('صافي المنفعة الفعلي للمبادرة','Initiative’s actual net benefit')}: <bdi>{money(financial(row).net)}</bdi></p>
      {row.rewardApproved&&row.rewardApprovedAt&&<p className="text-sm text-muted">{t('تاريخ الاعتماد','Approval date')}: <time dateTime={row.rewardApprovedAt}>{formatDate(row.rewardApprovedAt,language,timezone??'UTC')}</time></p>}
      {audience==='review'&&reviewAction?.(row)}
    </li>)}</ul>:empty(t('لا توجد سجلات تقدير مطابقة في نطاقك.','No matching recognition records in your scope.'))}
  </div>
}
