import { useId, useState, type FormEvent } from 'react'
import { DeliveryMetrics, deliveryTile } from './MadarDelivery'
import { formatDate } from './MadarInstitutionPages'
import { outline } from './MadarInstitutionUI'
import { actionClass, inputClass } from './MadarSignIn'
import { ui, type UiLanguage } from './madar-workspace-model'

type Pair=readonly [string,string]
type Status='todo'|'doing'|'blocked'|'done'
type Task={id:string;title:Pair;status:Status;owner:0|1;due:string}
type Initiative={id:string;title:Pair;completed:boolean}
type Project={id:string;start:string;due:string;tasks:Task[]}
const day=86_400_000
const lanes=['todo','doing','blocked','done'] as const
const dateFrom=(anchor:number,offset:number)=>new Date(anchor+offset*day).toISOString().slice(0,10)
const overdue=(due:string,today:string)=>due<today

export function ProjectPreview({initiatives,names,language,anchor,manager,summary}:{initiatives:Initiative[];names:[string,string];language:UiLanguage;anchor:number;manager:boolean;summary:boolean}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const id=useId()
  const today=dateFrom(anchor,0)
  const [edits,setProjects]=useState<Project[]>()
  const seed:Project[]=initiatives.slice(0,2).map((idea,index)=>({
    id:idea.id,start:dateFrom(anchor,-14-index*2),due:dateFrom(anchor,idea.completed?-2:8),
    tasks:[
      {id:'baseline',title:['قياس خط الأساس','Measure the baseline'],status:'done',owner:1,due:dateFrom(anchor,-10)},
      {id:'pilot',title:['تشغيل التجربة','Run the pilot'],status:idea.completed?'done':'doing',owner:0,due:dateFrom(anchor,idea.completed?-5:4)},
      {id:'review',title:['مراجعة نتائج التجربة','Review pilot results'],status:idea.completed?'done':'blocked',owner:1,due:dateFrom(anchor,-2)},
      ...(idea.completed?[]:[{id:'handover',title:['إعداد التسليم','Prepare handover'] as const,status:'todo' as const,owner:0 as const,due:dateFrom(anchor,8)}]),
    ],
  }))
  const projects=edits??seed
  const [selected,setSelected]=useState(initiatives[1]?.id??initiatives[0]?.id??'')
  const [filter,setFilter]=useState('all')
  const [candidate,setCandidate]=useState('')
  const [message,setMessage]=useState<Pair>()
  const titles=new Map(initiatives.map(i=>[i.id,t(...i.title)]))
  const available=initiatives.filter(i=>!i.completed&&!projects.some(p=>p.id===i.id))
  const complete=(p:Project)=>p.tasks.length>0&&p.tasks.every(task=>task.status==='done')
  const attention=(p:Project)=>p.tasks.some(task=>task.status==='blocked'||(task.status!=='done'&&overdue(task.due,today)))||(!complete(p)&&overdue(p.due,today))
  const visible=projects.filter(p=>summary||filter==='all'||(filter==='attention'?attention(p):complete(p)))
  const current=visible.find(p=>p.id===selected)??visible[0]
  const taskStates:Record<Status,string>={todo:t('للعمل','To do'),doing:t('قيد العمل','In progress'),blocked:t('متعطّلة','Blocked'),done:t('تمت','Done')}
  const status=(p:Project)=>complete(p)?t('مكتمل','Completed'):attention(p)?t('يحتاج متابعة','Needs attention'):t('قيد التنفيذ','In delivery')
  const date=(value:string)=>formatDate(`${value}T00:00:00Z`,language)
  const dateLabel=(value:string)=><time dateTime={value}>{date(value)}</time>
  function convert(){
    if(!manager||!available.some(i=>i.id===candidate))return
    setProjects(previous=>{const rows=previous??seed;return rows.some(p=>p.id===candidate)?rows:[...rows,{id:candidate,start:today,due:dateFrom(anchor,21),tasks:[{id:'pilot',title:['تخطيط التجربة','Plan the pilot'],status:'todo',owner:0,due:dateFrom(anchor,7)}]}]})
    setFilter('all');setSelected(candidate);setCandidate('')
    setMessage(['أُضيف مشروع افتراضي لهذه المبادرة.','A sample project was added for this initiative.'])
    requestAnimationFrame(()=>document.getElementById(`${id}-project`)?.focus())
  }
  function move(task:Task,next:Status){
    if(!current||(!manager&&task.owner!==0))return
    setProjects(rows=>(rows??seed).map(p=>p.id===current.id?{...p,tasks:p.tasks.map(item=>item.id===task.id?{...item,status:next}:item)}:p))
    setMessage(['تغيّرت حالة المهمة الافتراضية.','Sample task status updated.'])
    requestAnimationFrame(()=>(document.getElementById(`${id}-${current.id}-${task.id}`)??document.getElementById(`${id}-filter`))?.focus())
  }
  function add(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!manager||!current)return
    const form=event.currentTarget
    const fields=new FormData(form)
    const title=String(fields.get('title')??'').trim(),due=String(fields.get('due')??'')
    if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(due)){
      setMessage(['أدخل عنوانًا وتاريخًا للمهمة.','Enter a task title and due date.']);return
    }
    const task:Task={id:`task-${current.tasks.length}`,title:[title,title],status:'todo',owner:fields.get('owner')==='1'?1:0,due}
    setProjects(rows=>(rows??seed).map(p=>p.id===current.id?{...p,tasks:[...p.tasks,task]}:p))
    setMessage(['أُضيفت مهمة افتراضية إلى اللوحة.','A sample task was added to the board.']);form.reset()
  }
  return <section className="space-y-4 rounded-xl border border-line bg-panel p-4 sm:p-5" aria-labelledby={`${id}-title`}>
    <div className="border-s-4 border-accent ps-3"><span className="text-xs font-bold text-accent">{t('وضع المعاينة · بيانات افتراضية','PREVIEW MODE · SAMPLE DATA')}</span><h2 className="mt-1 text-xl font-bold" id={`${id}-title`}>{summary?t('تقرير المشاريع التجريبي','Sample project report'):t('إدارة المشاريع التجريبية','Sample project management')}</h2>
      <p className="mt-1 text-sm leading-6 text-muted">{t('التغييرات مؤقتة وتُزال عند تبديل المؤسسة أو الدور أو إعادة تحميل الصفحة.','Changes are temporary and reset when you switch institution or role, or reload the page.')}</p></div>
    <DeliveryMetrics items={[[t('المشاريع','Projects'),visible.length],[t('مكتملة','Completed'),visible.filter(complete).length],[t('تحتاج متابعة','Needs attention'),visible.filter(attention).length],[t('مهام مكتملة','Tasks done'),`${visible.flatMap(p=>p.tasks).filter(task=>task.status==='done').length}/${visible.flatMap(p=>p.tasks).length}`]]}/>
    {!summary&&<>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-bold">{t('تصفية المشاريع','Filter projects')}<select className={inputClass} id={`${id}-filter`} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t('كل المشاريع','All projects')}</option><option value="attention">{t('تحتاج متابعة','Needs attention')}</option><option value="completed">{t('مكتملة','Completed')}</option></select></label>
        <label className="min-w-0 text-sm font-bold">{t('المشروع','Project')}<select className={inputClass} id={`${id}-project`} value={current?.id??''} onChange={e=>setSelected(e.target.value)} disabled={!visible.length}>{!visible.length&&<option value="">{t('لا توجد مشاريع مطابقة','No matching projects')}</option>}{visible.map(p=><option key={p.id} value={p.id}>{titles.get(p.id)} · {status(p)}</option>)}</select></label>
      </div>
      {manager&&<div className={`${deliveryTile} flex flex-wrap items-end gap-2`}>
        <label className="min-w-0 flex-1 basis-52 text-sm font-bold">{t('مبادرة معتمدة للتحويل التجريبي','Approved idea for sample conversion')}<select className={inputClass} value={candidate} onChange={e=>setCandidate(e.target.value)}><option value="">{available.length?t('اختر مبادرة معتمدة','Choose an approved idea'):t('لا توجد مبادرات متاحة للتحويل','No ideas available to convert')}</option>{available.map(i=><option value={i.id} key={i.id}>{t(...i.title)}</option>)}</select></label>
        <button className={actionClass} type="button" disabled={!candidate} onClick={convert}>{t('إنشاء مشروع تجريبي','Create sample project')}</button>
      </div>}
      {message&&<p role="status" className="text-sm font-semibold text-accent">{t(...message)}</p>}
      {current&&<div className="space-y-4 border-t border-line pt-4">
        <header><h3 className="text-lg font-bold wrap-anywhere"><bdi>{titles.get(current.id)}</bdi></h3><p className="text-sm text-muted">{status(current)} · {t('مشروع افتراضي مرتبط بفكرة معتمدة','Sample project linked to an approved idea')}</p></header>
        <div className="grid gap-2 lg:grid-cols-3">
          <div className={deliveryTile}><h4 className="font-bold">{t('الفريق','Team')}</h4><ul className="mt-2 space-y-1 text-sm">{names.map((name,i)=><li key={name} className="wrap-anywhere"><bdi>{name}</bdi> · {i===0?t('مسؤول التنفيذ','Delivery lead'):t('متابعة وقياس','Measurement lead')}</li>)}</ul></div>
          <div className={deliveryTile}><h4 className="font-bold">{t('الجدول الزمني','Timeline')}</h4><ol className="mt-2 space-y-1 text-sm"><li>{t('البداية','Start')} · {dateLabel(current.start)}</li><li>{t('موعد التسليم','Target delivery')} · {dateLabel(current.due)}</li></ol></div>
          <div className={deliveryTile}><h4 className="font-bold">{t('المراحل الرئيسية','Milestones')}</h4><ol className="mt-2 space-y-1 text-sm">{['pilot','review'].flatMap(key=>current.tasks.filter(task=>task.id===key)).map(task=><li key={task.id}>{t(...task.title)} · {taskStates[task.status]} · {dateLabel(task.due)}</li>)}</ol></div>
        </div>
        <h4 className="font-bold">{t('لوحة المهام','Task board')}</h4>
        {!manager&&<p className="text-sm text-muted">{t('يمكنك تحديث مهام مسؤول التنفيذ فقط.','You can update delivery lead tasks only.')}</p>}
        <div className="grid items-start gap-2 sm:grid-cols-2 xl:grid-cols-4">{lanes.map(lane=>{
          const tasks=current.tasks.filter(task=>task.status===lane)
          return <div key={lane} className={deliveryTile}><h5 className="text-sm font-bold">{taskStates[lane]} <span className="ms-1 text-muted">({tasks.length})</span></h5>
            <ul className="mt-2 space-y-2">{tasks.map(task=><li key={task.id} className="space-y-1 rounded-lg border border-line bg-panel p-2.5 text-sm">
              <p className="font-bold wrap-anywhere" dir="auto">{t(...task.title)}</p><p className="text-muted wrap-anywhere"><bdi>{names[task.owner]}</bdi> · {dateLabel(task.due)}</p>
              {task.status!=='done'&&overdue(task.due,today)&&<p className="font-bold text-warning">{t('متأخرة','Overdue')}</p>}
              {(manager||task.owner===0)&&<label className="block font-semibold">{t('نقل المهمة','Move task')}<select id={`${id}-${current.id}-${task.id}`} aria-label={`${t('نقل المهمة','Move task')}: ${t(...task.title)}`} className={inputClass} value={task.status} onChange={e=>move(task,e.target.value as Status)}>{lanes.map(s=><option key={s} value={s}>{taskStates[s]}</option>)}</select></label>}
            </li>)}</ul>{!tasks.length&&<p className="mt-2 text-sm text-muted">{t('لا توجد مهام','No tasks')}</p>}
          </div>
        })}</div>
        {manager&&<form className={`${deliveryTile} grid items-end gap-2 sm:grid-cols-2 xl:grid-cols-4`} onSubmit={add}>
          <label className="min-w-0 text-sm font-bold">{t('عنوان المهمة','Task title')}<input name="title" className={inputClass} required maxLength={80} dir="auto"/></label>
          <label className="min-w-0 text-sm font-bold">{t('المكلّف','Assignee')}<select name="owner" className={inputClass}>{names.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
          <label className="min-w-0 text-sm font-bold">{t('الموعد النهائي','Due date')}<input name="due" type="date" className={inputClass} required defaultValue={today}/></label>
          <button className={outline} type="submit">{t('إضافة مهمة تجريبية','Add sample task')}</button>
        </form>}
      </div>}
    </>}
  </section>
}
