'use client'

import { useState } from 'react'
import { SignOut } from './MadarWorkspace'
import { WorkspaceShell, outline, panel } from './MadarInstitutionUI'
import { formatDate, Notice } from './MadarInstitutionPages'
import { ui, type MenuItem, type UiLanguage } from './madar-workspace-model'

type Row={id:string;name:string;slug:string;status:string;createdAt:string}
const menu:MenuItem[]=[
  ['home','نظرة عامة','dashboard','Overview'],['directory','المؤسسات','layers','Institutions'],
  ['onboarding','تهيئة المؤسسات','check','Onboarding'],['activity','النشاط الإداري','clock','Administrative activity'],
  ['settings','إعدادات المنصة','settings','Platform configuration'],
  ['notifications','تنبيهات المنصة','bell','Platform notifications'],
]

export default function PlatformWorkspace({language,name,rows,total}:{language:UiLanguage;name:string;rows:Row[];total:number}) {
  const [page,setPage]=useState('home')
  const [search,setSearch]=useState('')
  const [status,setStatus]=useState('all')
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const states:Record<string,string>={active:t('نشطة','Active'),pending:t('قيد التهيئة','Pending'),suspended:t('موقوفة','Suspended')}
  const filtered=rows.filter(row=>(page==='onboarding'?row.status==='pending':status==='all'||status===row.status)&&`${row.name} ${row.slug}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  function choose(next:string){setPage(next);setSearch('');setStatus('all');window.scrollTo(0,0)}
  const current=menu.find(item=>item[0]===page)!
  return <WorkspaceShell language={language} appearance="system" name={name} profile={t('مشغّل مَدار','MADAR platform operator')} menu={menu} page={page} choose={choose} signOut={<SignOut language={language} full/>}>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-bold text-accent">{t('إدارة مَدار · نطاق المنصة','MADAR • Platform administration')}</p><h1 className="mt-1 text-2xl font-bold">{t(current[1],current[3])}</h1></div><a className={outline} href={language==='ar'?'/platform?lang=en':'/platform'}>{t('English','العربية')}</a></div>
    {page==='home'&&<><Notice icon="lock" title={t('نطاق المنصة فقط','Platform scope only')}>{t('يعرض هذا السجل المؤسسات وحالتها، دون الأفكار أو التحديات أو بيانات الموظفين.','This console shows institutions and their status, not private ideas, challenges or employee records.')}</Notice>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[[t('إجمالي المؤسسات','Total institutions'),total],...Object.entries(states).map(([key,label])=>[label,rows.filter(row=>row.status===key).length])].map(([label,count],i)=><button key={label} className={`${panel} p-4 text-start hover:bg-soft`} onClick={()=>{choose('directory');if(i)setStatus(Object.keys(states)[i-1])}}><b className="block text-2xl tabular-nums">{count}</b><span className="text-sm text-muted">{label}</span></button>)}</div><p className="text-sm text-muted">{t('أعداد الحالات تخص أول ١٠٠ مؤسسة معروضة.','Status counts apply to the first 100 displayed institutions.')}</p></>}
    {(page==='directory'||page==='onboarding')&&<section className={`${panel} p-4`}>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px]"><label className="text-sm font-semibold">{t('بحث باسم المؤسسة أو المعرّف','Search name or slug')}<input className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-3" type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        {page==='directory'&&<label className="text-sm font-semibold">{t('الحالة','Status')}<select className="mt-1 block min-h-11 w-full rounded-md border border-line bg-canvas px-3" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">{t('كل الحالات','All statuses')}</option>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}</div>
      {filtered.length?<table className="w-full table-fixed text-start text-sm"><thead className="bg-soft text-accent"><tr>{[t('المؤسسة','Institution'),t('الحالة','Status'),t('تاريخ الإنشاء','Created')].map(label=><th key={label} scope="col" className="p-2 text-start">{label}</th>)}</tr></thead><tbody className="divide-y divide-line">
        {filtered.map(row=><tr key={row.id}><th scope="row" className="p-2 text-start font-semibold wrap-anywhere"><bdi>{row.name}</bdi><bdi className="block font-normal text-muted">{row.slug}</bdi></th><td className="p-2">{states[row.status]??row.status}</td><td className="p-2 tabular-nums">{formatDate(row.createdAt,language)}</td></tr>)}
      </tbody></table>:<Notice title={t('لا توجد مؤسسات مطابقة','No matching institutions')}>{t('غيّر التصفية أو تحقق من سجلات التهيئة.','Change the filter or review onboarding records.')}</Notice>}
    </section>}
    {page==='activity'&&<Notice icon="clock" title={t('سجل المنصة غير متصل','Platform activity feed not connected')}>{t('تواريخ إنشاء المؤسسات متاحة في الدليل. لا يصل سجل إجراءات مستقل إلى هذه الواجهة.','Institution creation dates are available in the directory. No separate action feed is connected.')}</Notice>}
    {page==='settings'&&<Notice icon="settings" title={t('إعدادات المنصة غير متصلة','Platform settings are not connected')}>{t('هذه الواجهة لا تعدّل المؤسسات أو حسابات المستخدمين أو إعدادات المنصة.','This console does not edit institutions, user accounts, or platform settings.')}</Notice>}
    {page==='notifications'&&<Notice icon="bell" title={t('لا توجد خدمة تنبيهات للمنصة','No platform notification service is connected')}>{t('هذا العرض مخصص للمنصة. لا يعرض تنبيهات المؤسسات أو بياناتها الخاصة.','This view is platform-only. It does not show institutional notifications or private records.')}<button type="button" className={`${outline} mt-3 block`} onClick={()=>choose('activity')}>{t('فتح النشاط الإداري','Open administrative activity')}</button></Notice>}
  </WorkspaceShell>
}
