'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { Icon } from './MadarVisuals'
import { InstitutionMark, outline, panel } from './MadarInstitutionUI'
import { roleName, ui, validColor, type Appearance, type Brand, type UiLanguage, type WorkspaceRole } from './madar-workspace-model'

export type Metric={label:string;value:number|string;icon:string;view:string}
export type Activity={id:string;date:string;label:string;title:string}
export const formatDate=(value:string,language:UiLanguage,timeZone='UTC')=>{
  const date=new Date(value)
  if(!Number.isFinite(date.getTime()))return '—'
  try{return new Intl.DateTimeFormat(language==='ar'?'ar':'en',{dateStyle:'medium',timeZone}).format(date)}
  catch{return new Intl.DateTimeFormat(language==='ar'?'ar':'en',{dateStyle:'medium',timeZone:'UTC'}).format(date)}
}

export function Notice({icon='info',title,children}:{icon?:string;title:string;children:ReactNode}) {
  return <div className="flex items-start gap-3 rounded-lg border border-line bg-canvas p-4 text-sm madar-night:bg-inset"><span className="grid size-9 shrink-0 place-items-center rounded-md bg-soft text-accent madar-night:text-info"><Icon name={icon} size={17}/></span><div className="min-w-0"><b>{title}</b><div className="mt-1 leading-6 text-muted">{children}</div></div></div>
}

export function ActivityList({events,language,timezone}:{events:Activity[];language:UiLanguage;timezone?:string|null}) {
  if(!events.length)return <Notice icon="clock" title={ui(language,'لا نشاط مسجّل بعد','No recorded activity yet')}>{ui(language,'تظهر هنا الإجراءات المتوفرة في سجلات نطاقك.','Available workflow activity will appear here.')}</Notice>
  return <ol className="divide-y divide-line">{events.map(event=><li key={event.id} className="flex items-center gap-3 py-3 text-sm"><span className="grid size-9 shrink-0 place-items-center rounded-md bg-soft text-accent"><Icon name="clock" size={16}/></span><div className="min-w-0 flex-1"><bdi className="block truncate font-semibold">{event.title}</bdi><p className="text-muted">{event.label}</p></div><time dateTime={event.date} className="shrink-0 text-muted tabular-nums">{formatDate(event.date,language,timezone??'UTC')}</time></li>)}</ol>
}

export function Overview({brand,role,language,name,metrics,stages,events,timezone,choose}:{brand:Brand;role:WorkspaceRole;language:UiLanguage;name:string;metrics:Metric[];stages:[string,number][];events:Activity[];timezone?:string|null;choose:(view:string)=>void}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const total=stages.reduce((sum,[,n])=>sum+n,0)
  const primary=role==='employee'?['idea',t('تقديم فكرة','Submit an idea'),'plus'] : role==='evaluator'?['queue',t('قائمة التقييم','Evaluation queue'),'review'] : role==='hr-administrator'?['reward',t('مراجعة المكافآت','Review rewards'),'trophy'] : ['challenge',t('إطلاق تحدٍّ','Launch a challenge'),'plus']
  const colors=['bg-[#6846a5]','bg-[#9270cb]','bg-[#b59bd8]','bg-[#49306f]']
  const stageTones=['madar-night:bg-chart-other','madar-night:bg-chart-cost',role==='evaluator'?'madar-night:bg-chart-gain':'madar-night:bg-chart-done','madar-night:bg-chart-gain','madar-night:bg-chart-loss']
  const stageColor=(i:number)=>[colors[i%colors.length],stageTones[i]].filter(Boolean).join(' ')
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><div className="flex items-center gap-2 text-sm font-semibold text-accent"><span className="size-2 rounded-full bg-accent"/>{roleName(role,language)}</div><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{t('نظرة عامة','Workspace overview')}</h1></div>
      <button onClick={()=>choose(primary[0])} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--madar-cta)] px-4 text-sm font-bold text-[var(--madar-on-cta)] hover:brightness-110"><Icon name={primary[2]} size={17}/>{primary[1]}</button>
    </div>
    <section style={validColor(brand.accent)?{borderBlockStartColor:validColor(brand.accent)}:undefined} className="relative isolate overflow-hidden rounded-xl border-t-4 border-[#9270cb] bg-[#49306f] p-5 text-[#f8f4fc] sm:p-7 madar-night:border madar-night:border-line madar-night:[border-block-start-color:var(--madar-line)]! madar-night:bg-night-hero madar-night:text-ink">
      <svg aria-hidden="true" viewBox="0 0 260 180" className="pointer-events-none absolute inset-y-0 end-0 -z-10 hidden h-full w-[36%] min-w-48 opacity-70 sm:block" fill="none">
        {[0,1,2,3,4].map(i=><ellipse key={i} cx="157" cy="90" rx={52+i*12} ry={22+i*5} transform={`rotate(${i*25-45} 157 90)`} stroke="#bda6de" strokeOpacity=".62" className="madar-night:stroke-control-edge"/>)}
        <circle cx="157" cy="90" r="5" fill="#eee7f7" className="madar-night:fill-accent"/><circle cx="91" cy="65" r="3" fill="#eee7f7" className="madar-night:fill-info"/><circle cx="211" cy="129" r="4" fill="#d8c8ef" className="madar-night:fill-info"/>
      </svg>
      <div className="flex items-center gap-3"><InstitutionMark brand={brand} small/><p className="min-w-0 text-sm font-semibold text-[#eee7f7] wrap-anywhere madar-night:text-ink"><bdi>{brand.name}</bdi></p></div>
      <h2 className="mt-4 text-2xl font-bold">{t('أهلًا،','Welcome,')} <bdi>{name}</bdi></h2>
      <p className="mt-2 max-w-xl text-sm leading-7 text-[#eee7f7] madar-night:text-muted">{t('تابع الأولويات والنشاط في نطاق عملك المصرّح به.','See the priorities and activity available in your authorized workspace.')}</p>
    </section>
    <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
      {metrics.map(metric=><button key={metric.label} onClick={()=>choose(metric.view)} className={`${panel} p-3 text-start hover:border-accent hover:bg-soft sm:p-4 madar-night:hover:border-control-edge madar-night:hover:bg-elevated`}>
        <div className="flex items-start justify-between gap-1"><span className={`grid size-9 place-items-center rounded-md bg-soft text-accent ${metric.icon==='check'||metric.icon==='trophy'?'madar-night:text-positive':metric.icon==='clock'?'madar-night:text-warning':'madar-night:text-info'}`}><Icon name={metric.icon} size={18}/></span><Icon name="arrow" size={14} className="text-muted ltr:rotate-180"/></div>
        <p className="mt-3 text-xl font-extrabold tabular-nums sm:text-2xl"><bdi>{metric.value}</bdi></p><p className="mt-1 text-sm leading-5 text-muted">{metric.label}</p>
      </button>)}
    </div>
    <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
      <section className={`${panel} p-4 sm:p-5`}>
        <h2 className="font-bold">{t('توزيع حالات الأفكار','Idea status breakdown')}</h2><p className="mt-1 text-sm text-muted">{t('بحسب السجلات المتاحة في هذه المساحة','Based on records available in this workspace')}</p>
        {total>0?<div aria-hidden="true" className="mt-5 flex h-3 overflow-hidden rounded-sm bg-soft madar-night:gap-px madar-night:bg-chart-track">{stages.map(([label,n],i)=>n>0?<span key={label} className={stageColor(i)} style={{flex:n}}/>:null)}</div>:<div aria-hidden="true" className="mt-5 h-3 rounded-sm bg-soft madar-night:bg-chart-track"/>}
        <dl className="mt-4 grid gap-x-5 gap-y-2 sm:grid-cols-2">{stages.map(([label,n],i)=><div key={label} className="flex items-center gap-2 text-sm"><span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${stageColor(i)}`}/><dt className="flex-1 text-muted">{label}</dt><dd className="font-bold tabular-nums">{n}</dd></div>)}</dl>
      </section>
      <section className={`${panel} p-4 sm:p-5`}><h2 className="mb-3 font-bold">{t('النشاط الأخير','Recent activity')}</h2><ActivityList events={events.slice(0,3)} language={language} timezone={timezone}/></section>
    </div>
    <p className="text-sm text-muted">{t('تعكس المؤشرات السجلات المعروضة؛ لا تتجاوز ١٠٠ سجل من كل نوع.','Metrics describe the displayed records, up to 100 per record type.')}</p>
  </>
}

export function InvitationPanel({departments,language}:{departments:{id:string;name:string}[];language:UiLanguage}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const statuses=[t('قيد الانتظار','Pending'),t('مقبولة','Accepted'),t('منتهية','Expired'),t('ملغاة','Revoked')]
  const [status,setStatus]=useState(0)
  const [review,setReview]=useState<{name:string;email:string;department:string;role:string;expiry:string}>()
  function prepare(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    setReview({name:String(form.get('name')).trim(),email:String(form.get('email')).trim(),department:departments.find(d=>d.id===form.get('department'))?.name??t('بلا قسم','No department'),role:String(form.get('role')),expiry:String(form.get('expiry')??'')})
  }
  const input='mt-1.5 block min-h-11 w-full rounded-md border border-line bg-panel px-3 py-2 text-ink'
  return <div className="grid gap-4 xl:grid-cols-[1fr_1.15fr]">
    <div className={`${panel} space-y-4 p-4`}>
      <h2 className="font-bold">{t('تحضير مسودة دعوة','Prepare an invitation draft')}</h2>
      <form onSubmit={prepare} onChange={()=>setReview(undefined)} className="space-y-3 text-sm">
        <label className="block font-semibold">{t('اسم الموظف','Employee name')}<input className={input} name="name" required minLength={2} maxLength={100}/></label>
        <label className="block font-semibold">{t('بريد العمل','Work email')}<input className={input} name="email" type="email" required maxLength={254} dir="ltr"/></label>
        <label className="block font-semibold">{t('القسم','Department')}<select className={input} name="department"><option value="">{t('بلا قسم','No department')}</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="block font-semibold">{t('الدور المطلوب','Requested role')}<select className={input} name="role">{(['employee','evaluator','hr-administrator','department-manager'] as const).map(role=><option key={role} value={roleName(role,language)}>{roleName(role,language)}</option>)}</select></label>
        <label className="block font-semibold">{t('انتهاء مقترح (اختياري)','Proposed expiry (optional)')}<input className={input} name="expiry" type="date"/></label>
        <button className={outline}>{t('مراجعة المسودة','Review draft')}</button>
      </form>
      {review&&<div role="status" className="rounded-md bg-soft p-3 text-sm"><b>{t('مسودة محلية · لم تُرسل','Local draft · Not sent')}</b><p className="mt-1 wrap-anywhere"><bdi>{review.name} · {review.email} · {review.department} · {review.role}{review.expiry?` · ${review.expiry}`:''}</bdi></p></div>}
      <button disabled className={`${outline} text-muted`}>{t('إرسال الدعوة غير متاح','Sending is unavailable')}</button>
    </div>
    <div className={`${panel} p-4`}>
      <h2 className="font-bold">{t('سجل الدعوات','Invitation history')}</h2>
      <div aria-label={t('حالة الدعوة','Invitation status')} className="my-3 flex flex-wrap gap-1">{statuses.map((item,i)=><button type="button" onClick={()=>setStatus(i)} aria-pressed={status===i} className="min-h-11 rounded-md border border-line px-3 text-sm font-semibold aria-pressed:bg-soft aria-pressed:text-accent" key={item}>{item}</button>)}</div>
      <Notice title={`${statuses[status]} · ${t('البيانات غير متاحة','Data unavailable')}`}>{t('لا توجد واجهة متصلة لقراءة الدعوات أو إرسالها أو إلغائها. تعديل المسودة لا يغيّر أي سجل ولا يرسل بريدًا.','No connected interface can list, send or revoke invitations. Editing this draft changes no records and sends no email.')}</Notice>
    </div>
  </div>
}

export function BrandingPanel({brand,language,appearance,timezone,defaultLanguage,englishEnabled,aiOptIn}:{brand:Brand;language:UiLanguage;appearance:Appearance;timezone?:string|null;defaultLanguage?:string|null;englishEnabled:boolean;aiOptIn:boolean}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const colors=[[t('الأساسي','Primary'),validColor(brand.primary)],[t('الثانوي','Secondary'),undefined],[t('التمييز','Accent'),validColor(brand.accent)]] as const
  const settings=[[t('اللغة الافتراضية','Default language'),defaultLanguage==='en'?'English':defaultLanguage==='ar'?'العربية':'—'],[t('المنطقة الزمنية','Time zone'),timezone??'—'],[t('مظهر المؤسسة','Institution appearance'),appearance==='dark'?t('داكن','Dark'):appearance==='light'?t('فاتح','Light'):t('النظام','System')],[t('الإنجليزية في إعدادات المؤسسة','English in institutional settings'),englishEnabled?t('مفعّلة','Enabled'):t('غير مفعّلة','Not enabled')],[t('المساعدة التوليدية','Generative assistance'),aiOptIn?t('سُمح بها في إعدادات المؤسسة','Opted in by the institution'):t('غير مفعّلة للمؤسسة','Not opted in')]]
  return <div className="space-y-4">
    <div className="flex items-center gap-3"><InstitutionMark brand={brand}/><div><p className="text-sm text-muted">{t('الاسم والشعار','Name & logo')}</p><b><bdi>{brand.name}</bdi></b></div></div>
    <dl className="grid gap-2 sm:grid-cols-3">{colors.map(([label,color])=><div key={label} className="rounded-md border border-line p-3"><dt className="text-sm text-muted">{label}</dt><dd className="mt-1 flex items-center gap-2 text-sm font-bold">{color&&<span aria-hidden="true" className="size-4 rounded-sm border border-line" style={{backgroundColor:color}}/>}<bdi>{color??t('غير محدّد','Not set')}</bdi></dd></div>)}</dl>
    <dl className="divide-y divide-line">{settings.map(([label,value])=><div className="flex flex-wrap justify-between gap-2 py-2.5 text-sm" key={label}><dt className="text-muted">{label}</dt><dd className="font-semibold"><bdi>{value}</bdi></dd></div>)}</dl>
    <Notice icon="lock" title={t('عرض الإعدادات الحالية فقط','Current settings are read-only')}>{t('تعديل الهوية ورفع الشعار وحفظ الإعدادات غير متاح في هذه الواجهة. زر المظهر يغيّر العرض الحالي فقط.','Editing branding, uploading a logo and saving settings are not connected here. The appearance control changes only the current view.')}</Notice>
  </div>
}
