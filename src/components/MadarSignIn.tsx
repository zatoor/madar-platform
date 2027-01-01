'use client'

import Image from 'next/image'
import { Icon, Mark } from './MadarVisuals'
import { useEffect, useState, type FormEvent } from 'react'
import { outline, Surface } from './MadarInstitutionUI'
import { ui, workspaceHref, type UiLanguage } from './madar-workspace-model'

export const inputClass = 'mt-2 block min-h-12 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus-visible:outline-accent'
export const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--madar-cta,#b9a5ff)] px-4 py-2 text-sm font-bold text-[var(--madar-on-cta,#120539)] transition hover:brightness-110 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-75'

export function MadarMark() {
  return <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#6846cc] text-[#f4efff] [&>svg]:size-9 madar-night:bg-night-mark madar-night:text-night-mark-ink"><Mark/></span>
}

export default function SignIn({institutionSlug,language='ar'}:{institutionSlug?:string;language?:UiLanguage}) {
  const [locale,setLocale]=useState(language)
  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get('lang')
    if(requested==='en'||requested==='ar')setLocale(requested)
  },[])
  const t=(ar:string,en:string)=>ui(locale,ar,en)
  const [method,setMethod] = useState<'password'|'microsoft'>('password')
  const [pending,setPending] = useState(false)
  const [error,setError] = useState('')
  const [show,setShow] = useState(false)
  const [dark,setDark] = useState(false)
  const [artFailed,setArtFailed] = useState(false)
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true);setError('')
    const form=new FormData(e.currentTarget)
    try {
      const res=await fetch('/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.get('email'),password:form.get('password')})})
      if(res.ok){window.location.assign(institutionSlug?workspaceHref(institutionSlug,undefined,locale):locale==='en'?'/workspace?lang=en':'/workspace');return}
      setError(res.status===429?t('طلبات كثيرة. حاول مرة أخرى بعد قليل.','Too many attempts. Try again shortly.'):t('تعذّر تسجيل الدخول. تحقق من بياناتك أو راجع مسؤول حسابك.','Could not sign in. Check your credentials or contact your account administrator.'))
    } catch {setError(t('تعذّر الاتصال. حاول مرة أخرى.','Connection failed. Please try again.'))}
    setPending(false)
  }
  return <Surface language={locale} appearance={dark?'dark':'light'}><main className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,min(50vw,92svh))]">
    <section className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 py-5 sm:px-10 sm:py-8">
      <header className="flex items-center gap-2"><MadarMark/><b className="text-2xl">{t('مَدار','MADAR')}</b><button type="button" onClick={()=>setDark(!dark)} aria-label={t('المظهر الداكن','Dark appearance')} aria-pressed={dark} className="ms-auto grid size-11 shrink-0 place-items-center rounded-md border border-line bg-panel hover:bg-soft"><Icon name={dark?'moon':'sun'} size={17}/></button><button type="button" onClick={()=>{setLocale(locale==='ar'?'en':'ar');setError('')}} lang={locale==='ar'?'en':'ar'} className="min-h-11 rounded-md border border-line bg-panel px-3 text-sm font-bold hover:bg-soft">{t('English','العربية')}</button></header>
      <div className="my-auto py-8">
        <div className="inline-flex max-w-full items-center gap-2 rounded-md bg-soft px-3 py-1.5 text-sm font-semibold text-accent"><Icon name={institutionSlug?'lock':'layers'} size={16}/><span className="min-w-0 wrap-anywhere">{institutionSlug?<bdi>{institutionSlug}</bdi>:t('منصة الابتكار المؤسسي','Institutional innovation')}</span></div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-[42px]">{t('تسجيل الدخول إلى مَدار','Sign in to MADAR')}</h1>
        <p className="mt-2 text-sm leading-7 text-muted">{institutionSlug?t('سجّل دخولك للتحقق من عضويتك وعرض هوية المؤسسة ومساحة عملك.','Sign in to verify your membership and open this workspace.'):t('أدخل بيانات حساب العمل. ستظهر لك المساحات والأدوار المصرّح بها بعد تسجيل الدخول.','Use your work credentials to open the workspaces available to your account.')}</p>
        <fieldset disabled={pending} className="mt-6"><legend className="sr-only">{t('طريقة تسجيل الدخول','Sign-in method')}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-panel p-1">
            <button type="button" className="min-h-11 rounded-md px-2 text-sm font-bold aria-pressed:bg-soft aria-pressed:text-accent" aria-pressed={method==='password'} onClick={()=>setMethod('password')}>{t('بريد العمل','Work email')}</button>
            <button type="button" className="min-h-11 rounded-md px-2 text-sm font-bold aria-pressed:bg-soft aria-pressed:text-accent" aria-pressed={method==='microsoft'} onClick={()=>setMethod('microsoft')}>{t('حساب المؤسسة','Enterprise SSO')}</button>
          </div>
        </fieldset>
        {method==='password'?<form className="mt-5 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-bold">{t('بريد العمل','Work email')}<input required type="email" name="email" autoComplete="username" placeholder="name@company.com" dir="ltr" maxLength={254} className={inputClass}/></label>
          <div><label className="block text-sm font-bold" htmlFor="madar-password">{t('كلمة المرور','Password')}</label><div className="relative"><input required id="madar-password" type={show?'text':'password'} name="password" autoComplete="current-password" maxLength={128} className={`${inputClass} pe-20`}/><button type="button" onClick={()=>setShow(v=>!v)} aria-pressed={show} className="absolute inset-y-0 end-0 min-w-16 rounded-lg px-3 text-sm font-bold text-accent">{show?t('إخفاء','Hide'):t('إظهار','Show')}</button></div></div>
          {error&&<p role="alert" className="rounded-lg bg-warning/10 p-3 text-sm text-warning">{error}</p>}
          <button className={`${actionClass} w-full`} type="submit" disabled={pending}>{pending?t('جارٍ تسجيل الدخول…','Signing in…'):t('دخول إلى مساحة العمل','Continue to workspace')}<Icon name="arrow" size={17} className="ltr:rotate-180"/></button>
        </form>:<section className="mt-5 rounded-lg border border-line bg-panel p-4"><h2 className="font-bold">{t('الدخول الموحّد غير مفعّل','Enterprise sign-in is not configured')}</h2><p className="mt-1 text-sm leading-7 text-muted">{t('ربط Microsoft Entra ID غير مفعّل. استخدم بريد العمل وكلمة المرور.','Microsoft Entra ID is not connected. Use your work email and password.')}</p></section>}
        <div className="mt-5 border-t border-line pt-4">
          <a className={`${outline} w-full border-accent text-accent`} href={locale==='en'?'/workspace/preview?lang=en':'/workspace/preview'}><Icon name="layers" size={17}/>{t('الدخول بحساب تجريبي','Enter Demo Account')}</a>
          <p className="mt-2 text-sm text-muted">{t('استكشف مساحة افتراضية دون تسجيل الدخول.','Explore a sample workspace without signing in.')}</p>
        </div>
        <p className="mt-4 text-sm leading-7 text-muted">{t('تواصل مع مسؤول الحسابات للحصول على المساعدة. الدعوات والاستعادة بالبريد غير مفعّلتين.','For assistance, contact your account administrator. Email invitations and password recovery are not enabled.')}</p>
      </div>
      <footer className="border-t border-line pt-2"><a className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-accent hover:underline" href={locale==='en'?'/workspace?lang=en':'/workspace'}>{t('عرض مساحاتي المصرّح بها','Find my workspaces')} <Icon name="arrow" size={16} className="ltr:rotate-180"/></a></footer>
    </section>
    <aside className="relative isolate hidden min-w-0 flex-col justify-end overflow-hidden bg-[#0d0820] text-[#f5f2f8] lg:flex madar-night:bg-rail">
      {artFailed?<p className="absolute inset-x-0 top-1/3 text-center text-sm text-[#eee7f7]">{t('تعذّر تحميل صورة مَدار.','MADAR artwork could not be loaded.')}</p>:<Image src="/madar-orbit.webp" alt="" fill sizes="(min-width: 1024px) min(50vw, 92svh), 1px" className="-z-10 object-cover object-top [@media(max-aspect-ratio:5/4)]:object-contain" onError={()=>setArtFailed(true)}/>}
      <div className="relative bg-linear-to-b from-[#0d0820]/45 to-[#0d0820] px-8 py-6 xl:px-14 xl:py-8 madar-night:from-rail/55 madar-night:to-rail">
        <p className="mb-2 text-sm font-bold text-[#e8dcf7]">{t('مساحة للمؤسسات والفرق','FOR INSTITUTIONS AND TEAMS')}</p><p className="max-w-lg text-3xl font-bold leading-snug xl:text-4xl">{t('من فكرة الفريق إلى أثر المؤسسة.','From a team’s idea to institutional impact.')}</p><p className="mt-3 max-w-md text-sm leading-7 text-[#eee7f7]">{t('التحديات والأفكار والتقييمات، ضمن مساحة عمل واحدة لكل مؤسسة.','Challenges, ideas and evaluations, together in a dedicated workspace for your institution.')}</p>
      </div>
    </aside>
  </main></Surface>
}
