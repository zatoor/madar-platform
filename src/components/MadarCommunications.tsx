'use client'

import { useRef, useState, type FormEvent } from 'react'
import { Icon } from './MadarVisuals'
import { outline } from './MadarInstitutionUI'
import { formatDate, Notice } from './MadarInstitutionPages'
import { actionClass, inputClass } from './MadarSignIn'
import { categories, type Announcement, type Category, type CommunicationSample, type FeedState } from './madar-communications'
import { ui, type UiLanguage, type WorkspaceRole } from './madar-workspace-model'

const keys=Object.keys(categories) as Category[]
const button=`${outline} aria-pressed:bg-soft aria-pressed:text-accent`
const tile='min-w-0 rounded-xl border border-line bg-canvas p-4 sm:p-5'
const dateLabel=(date:string,language:UiLanguage,timezone:string)=>new Intl.DateTimeFormat(language,{dateStyle:'medium',timeStyle:'short',timeZone:timezone}).format(new Date(date))
function displayDate(date:string,language:UiLanguage,timezone:string){
  try{return dateLabel(date,language,timezone)}catch{return formatDate(date,language)}
}
export type SampleInbox={unread:Set<string>;markRead:(ids:string[])=>void;preferences:Record<string,boolean>;toggle:(id:string)=>void}

export function NotificationCenter({language,timezone,feed,sample,open}:{language:UiLanguage;timezone:string;feed:FeedState;sample?:SampleInbox;open:(view:string,record?:string)=>void}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const [section,setSection]=useState<'inbox'|'preferences'>('inbox')
  const [category,setCategory]=useState<Category|'all'>('all')
  const [read,setRead]=useState<'all'|'unread'|'read'>('all')
  const filters=useRef<HTMLDivElement>(null)
  const items=feed.status==='ready'?feed.items:[]
  const visible=items.filter(item=>(category==='all'||item.category===category)&&(!sample||read==='all'||sample.unread.has(item.id)===(read==='unread')))
  const prefs=[['inApp',t('داخل التطبيق','In-app notifications')],['email',t('البريد الإلكتروني','Email notifications')],...keys.map(k=>[k,t(categories[k].label[0],categories[k].label[1])])]
  return <div className="space-y-5">
    <div className={`${tile} flex flex-wrap items-center justify-between gap-3`}>
      <div className="min-w-0">
        <p className="text-sm font-bold text-accent">{sample?t('صندوق تجريبي','Sample inbox'):t('نشاط مساحة العمل','Workspace activity')}</p>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{sample?t('حالات القراءة والتفضيلات مؤقتة وتُصفّر عند تغيير النطاق أو إعادة التحميل.','Read states and preferences are temporary and reset when you switch scope or reload.'):t('ملخص للأنشطة من السجلات المتاحة لدورك. لا يوجد صندوق إشعارات متصل أو تتبع للقراءة.','Activity from records available to your role. No notification delivery or read tracking is connected.')}</p>
      </div>
      <nav aria-label={t('أقسام التنبيهات','Notification sections')} className="flex flex-wrap gap-2">
        <button type="button" className={button} aria-pressed={section==='inbox'} onClick={()=>setSection('inbox')}>{t('التنبيهات','Inbox')}</button>
        <button type="button" className={button} aria-pressed={section==='preferences'} onClick={()=>setSection('preferences')}>{t('التفضيلات','Preferences')}</button>
      </nav>
    </div>
    {section==='preferences'?<section className={`${tile} space-y-4`}>
      <h2 className="text-lg font-bold">{t('تفضيلات التنبيهات','Notification preferences')}</h2>
      <p className="text-sm leading-6 text-muted">{sample?t('هذه تجربة للإعدادات فقط؛ لا تُغيّر سجل النشاط ولا ترسل إشعارات أو رسائل بريدية.','These settings are a demonstration only. They do not change the activity history or send in-app or email notifications.'):t('لا توجد تفضيلات شخصية متصلة. هذه الخيارات للعرض ولا يمكن حفظها.','Personal preferences are not connected. These options are informational and cannot be saved.')}</p>
      {sample?<fieldset className="grid gap-2 sm:grid-cols-2"><legend className="sr-only">{t('خيارات المعاينة','Preview preferences')}</legend>{prefs.map(([id,label])=><label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line bg-panel px-3 text-sm font-semibold"><input className="size-4 accent-accent" type="checkbox" checked={sample.preferences[id]??(id!=='email')} onChange={()=>sample.toggle(id)}/>{label}</label>)}</fieldset>
        :<ul className="grid gap-2 sm:grid-cols-2">{prefs.map(([id,label])=><li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-sm"><span>{label}</span><span className="text-muted">{t('غير متاح','Unavailable')}</span></li>)}</ul>}
    </section>:<>
      <div ref={filters} tabIndex={-1} className={`${tile} flex flex-wrap items-end gap-3`}>
        <label className="min-w-0 flex-1 basis-40 text-sm font-semibold">{t('الفئة','Category')}<select className={inputClass} value={category} onChange={e=>setCategory(e.target.value as Category|'all')}><option value="all">{t('جميع الفئات','All categories')}</option>{keys.map(key=><option key={key} value={key}>{t(categories[key].label[0],categories[key].label[1])}</option>)}</select></label>
        {sample&&<><label className="min-w-0 flex-1 basis-40 text-sm font-semibold">{t('حالة القراءة','Read status')}<select className={inputClass} value={read} onChange={e=>setRead(e.target.value as typeof read)}><option value="all">{t('كل التنبيهات','All notifications')}</option><option value="unread">{t('غير مقروءة','Unread')}</option><option value="read">{t('مقروءة','Read')}</option></select></label>
          <button type="button" className={`${outline} disabled:cursor-not-allowed disabled:text-muted`} disabled={!sample.unread.size} onClick={()=>{sample.markRead([...sample.unread]);filters.current?.focus()}}>{t('تعيين الكل كمقروء','Mark all as read')}</button></>}
      </div>
      {feed.status==='loading'?<p role="status" aria-busy="true" className={tile}>{t('جارٍ تحميل النشاط…','Loading activity…')}</p>:feed.status==='error'?<p role="alert" className={tile}>{t('تعذّر عرض النشاط. حاول فتح مساحة العمل مرة أخرى.','Activity could not be displayed. Try reopening the workspace.')}</p>:<>
        <p role="status" className="text-sm text-muted">{t('العناصر المعروضة:','Items shown:')} <bdi className="tabular-nums">{visible.length}</bdi>{sample&&<> · {t('غير مقروءة:','Unread:')} <bdi className="tabular-nums">{sample.unread.size}</bdi></>}</p>
        {visible.length?<ul className="grid gap-2">{visible.map(item=>{
          const {label,icon,tone}=categories[item.category]
          const unread=sample?.unread.has(item.id)
          return <li key={item.id} className={`flex flex-wrap items-start gap-3 rounded-xl border p-3 sm:p-4 ${unread?'border-accent/55 bg-soft madar-night:bg-chrome':'border-line bg-panel'}`}>
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg bg-canvas ${tone}`}><Icon name={icon} size={18}/></span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">{t(label[0],label[1])}
                {sample&&<span className={`rounded-full px-2 py-0.5 text-xs font-bold ${unread?'bg-panel text-accent':'bg-canvas text-muted'}`}>{unread?t('غير مقروء','Unread'):t('مقروء','Read')}</span>}
              </p>
              <h2 className="mt-1 font-bold wrap-anywhere">{t(...item.label)}</h2>
              {item.subject&&<p className="text-sm text-muted wrap-anywhere"><bdi>{item.subject}</bdi></p>}
              {item.date&&<p className="mt-1 text-sm text-muted">{item.isDue&&`${t('الموعد النهائي:','Due:')} `}<time className="tabular-nums" dateTime={item.date}>{displayDate(item.date,language,timezone)}</time></p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={outline} aria-label={`${t('فتح النشاط','Open activity')}: ${t(...item.label)}${item.subject?` — ${item.subject}`:''}`} onClick={()=>{if(unread)sample?.markRead([item.id]);open(item.view,item.record)}}>{t('فتح النشاط','Open activity')}</button>
              {unread&&<button type="button" className={outline} onClick={()=>{sample?.markRead([item.id]);filters.current?.focus()}}>{t('تعيين كمقروء','Mark as read')}</button>}
            </div>
          </li>
        })}</ul>:<Notice icon="bell" title={t('لا يوجد نشاط مطابق','No matching activity')}>{t('غيّر عوامل التصفية أو عد عند توفر نشاط في هذا النطاق.','Change filters or check again when activity is available in this workspace.')}</Notice>}
      </>}
    </>}
  </div>
}

export function InternalCommunication({language,timezone,role,departments,sample,entries,onUpdate,initialId}:{language:UiLanguage;timezone:string;role:WorkspaceRole;departments:{id:string;name:string}[];sample?:CommunicationSample;entries:Announcement[];onUpdate?:(item:Announcement,remove?:boolean)=>void;initialId?:string}) {
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const manager=role==='department-manager'||role==='institution-administrator'
  const editor=!!sample&&manager&&!!onUpdate
  const [mode,setMode]=useState<'announcements'|'messages'|'manage'>('announcements')
  const [editing,setEditing]=useState<Announcement>()
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const firstDepartment=sample?.department
  const audiences=sample&&role==='department-manager'?departments.filter(d=>d.id===firstDepartment?.id):departments
  const list=sample?entries.filter(a=>!a.department||role==='institution-administrator'||a.department.id===firstDepartment?.id&&['employee','department-manager'].includes(role)):[]
  const audience=(a:Announcement)=>a.department?.name??t('المؤسسة بأكملها','Entire institution')
  function edit(item?:Announcement){setEditing(item);setError('');setStatus('');setMode('manage')}
  function publish(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!editor||!sample||!onUpdate)return
    const data=new FormData(e.currentTarget), title=String(data.get('title')??'').trim(),body=String(data.get('body')??'').trim()
    const target=String(data.get('audience')??'')
    const department=audiences.find(d=>d.id===target)
    if(!title||!body||(target? !department : role!=='institution-administrator')){
      setError(t('أدخل عنوانًا ونصًا واختر جمهورًا متاحًا.','Enter a title and body and select an available audience.'));return
    }
    onUpdate({id:editing?.id??crypto.randomUUID(),title,body,author:sample.author,date:editing?.date??new Date().toISOString(),department,important:data.has('important')})
    setStatus(t('تم تحديث المعاينة فقط. لم يُرسل الإعلان.','Preview updated only. No announcement was sent.'));setMode('announcements')
  }
  return <div className="space-y-5">
    <div className={tile}>
      <p className="mb-3 text-sm leading-6 text-muted">{sample?t('إعلانات وهمية لنطاق المعاينة الحالي فقط. لا تتم مراسلة أي شخص.','Fictional announcements for this preview scope only. No one is contacted.'):t('مساحة للإعلانات المؤسسية والأقسام. لا توجد خدمة نشر أو مراسلة متصلة.','A space for institution and department announcements. Publishing and messaging are not connected.')}</p>
      <nav className="flex flex-wrap gap-2" aria-label={t('أقسام التواصل','Communication sections')}>
        <button type="button" className={button} aria-pressed={mode==='announcements'} onClick={()=>{setMode('announcements');setStatus('')}}>{t('الإعلانات','Announcements')}</button>
        <button type="button" className={button} aria-pressed={mode==='messages'} onClick={()=>{setMode('messages');setStatus('')}}>{t('الرسائل','Messages')}</button>
        {manager&&<button type="button" className={button} aria-pressed={mode==='manage'} onClick={()=>edit()}>{t('إدارة الإعلانات','Manage announcements')}</button>}
      </nav>
    </div>
    <p role="status" className={status?'text-sm font-semibold text-positive':'sr-only'}>{status}</p>
    {mode==='announcements'&&(list.length?<ul className="grid gap-3">{[...list].sort((a,b)=>Number(!!b.important)-Number(!!a.important)||b.date.localeCompare(a.date)).map(a=><li key={a.id} className={tile}>
      <details open={initialId===a.id||undefined}><summary className="min-h-11 cursor-pointer py-2 text-start font-bold wrap-anywhere"><bdi>{a.title}</bdi>{a.important&&<span className="ms-2 text-sm text-warning">{t('مهم','Important')}</span>}</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 wrap-anywhere" dir="auto">{a.body}</p>
      </details>
      <p className="mt-2 text-sm text-muted wrap-anywhere"><bdi>{a.author}</bdi> · <time className="tabular-nums" dateTime={a.date}>{displayDate(a.date,language,timezone)}</time> · {t('الجمهور:','Audience:')} <bdi>{audience(a)}</bdi></p>
      {editor&&!a.id.startsWith('preview-')&&<div className="mt-3 flex flex-wrap gap-2">
        <button className={outline} type="button" onClick={()=>edit(a)}>{t('تعديل المثال','Edit sample')}</button>
        <button className={outline} type="button" onClick={()=>{onUpdate?.(a,true);setStatus(t('أُزيل الإعلان من المعاينة فقط.','Announcement removed from preview only.'))}}>{t('حذف المثال','Remove sample')}</button>
      </div>}
    </li>)}</ul>:<Notice title={t('لا توجد إعلانات متاحة','No announcements available')}>{sample?t('لا توجد إعلانات لهذا الجمهور في المعاينة.','There are no sample announcements for this audience.'):t('لم تُربط بعد قائمة إعلانات مصرح بها لهذا النطاق.','An authorized announcement feed is not connected for this workspace.')}</Notice>)}
    {mode==='manage'&&(editor?<form key={editing?.id??'new'} onSubmit={publish} className={`${tile} max-w-2xl space-y-4`}>
      <h2 className="text-lg font-bold">{editing?t('تعديل إعلان تجريبي','Edit sample announcement'):t('إنشاء إعلان تجريبي','Create sample announcement')}</h2>
      <label className="block text-sm font-bold">{t('عنوان الإعلان','Announcement title')}<input name="title" className={inputClass} required maxLength={100} defaultValue={editing?.title} dir="auto"/></label>
      <label className="block text-sm font-bold">{t('نص الإعلان','Announcement body')}<textarea name="body" className={inputClass} required maxLength={1500} rows={4} defaultValue={editing?.body} dir="auto"/></label>
      <label className="block text-sm font-bold">{t('الجمهور','Audience')}<select name="audience" className={inputClass} defaultValue={editing?.department?.id??(role==='department-manager'?audiences[0]?.id:'')} required={role==='department-manager'}>{role==='institution-administrator'&&<option value="">{t('المؤسسة بأكملها','Entire institution')}</option>}{audiences.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-accent" name="important" defaultChecked={editing?.important}/>{t('تمييز كتحديث مهم','Mark as important')}</label>
      {error&&<p role="alert" className="rounded-lg p-3 text-sm text-warning">{error}</p>}
      <button type="submit" className={actionClass}>{editing?t('تحديث المثال فقط','Update sample only'):t('نشر في المعاينة فقط','Publish in preview only')}</button>
    </form>:<Notice title={t('إدارة الإعلانات غير متصلة','Announcement management is not connected')}>{t('النشر والتعديل والحذف تتطلب خدمة إعلانات بصلاحيات المؤسسة والقسم.','Publishing, editing, and deletion require an announcement service with institution and department permissions.')}</Notice>)}
    {mode==='messages'&&<div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className={tile}><h2 className="font-bold">{t('المحادثات','Conversations')}</h2><p className="mt-2 text-sm text-muted">{t('لا تتوفر محادثات.','No conversations are available.')}</p></section>
      <section className={`${tile} space-y-4`}><h2 className="font-bold">{t('الرسائل الداخلية غير متصلة','Internal messaging is not connected')}</h2>
        <p className="min-h-20 rounded-lg border border-line bg-panel p-3 text-sm text-muted">{t('لا توجد رسائل. يلزم توفر خدمة محادثات ومشاركين مصرح لهم لقراءة الرسائل أو إرسالها.','No messages. Reading or sending requires a conversation service with authorized participants.')}</p>
        <label className="block text-sm font-semibold">{t('محرر الرسالة (غير متاح)','Message composer (unavailable)')}<textarea className={inputClass} rows={2} disabled/></label>
        <button type="button" className={outline} disabled>{t('إرسال','Send')}</button>
      </section>
    </div>}
  </div>
}
