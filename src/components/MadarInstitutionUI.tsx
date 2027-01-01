'use client'

import Image from 'next/image'
import { Fragment, useRef, useState, type ReactNode } from 'react'
import { Icon, Mark } from './MadarVisuals'
import { roleName, ui, validColor, workspaceHref, type Appearance, type Brand, type MenuItem, type UiLanguage, type WorkspaceChoice } from './madar-workspace-model'

export const outline='inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line bg-panel px-3 text-sm font-semibold text-ink hover:bg-soft madar-night:border-control-edge madar-night:hover:bg-hover-surface'
export const panel='min-w-0 rounded-xl border border-line bg-panel'
const navDividers=new Set(['challenges','impact','audit'])

export function InstitutionMark({brand,small=false}:{brand?:Brand;small?:boolean}) {
  const [failed,setFailed]=useState<string>()
  const url=brand?.logo
  const primary=validColor(brand?.primary)
  const accent=validColor(brand?.accent)
  return <span aria-hidden="true" style={primary||accent?{borderBlockEndColor:primary,borderInlineStartColor:accent}:undefined}
    className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg border bg-soft font-bold text-accent ${small?'size-9 text-base':'size-12 text-lg'} ${primary||accent?'border-2':'border-line'}`}>
    {url&&failed!==url?<Image src={url} alt="" fill sizes={small?'36px':'48px'} className="object-contain p-1.5" onError={()=>setFailed(url)}/>
      :brand?.name?<span>{Array.from(brand.name.trim())[0]?.toUpperCase()}</span>:<Mark/>}
  </span>
}

export function Surface({language,appearance='light',children}:{language:UiLanguage;appearance?:Appearance;children:ReactNode}) {
  return <div className="madar-enterprise min-h-dvh bg-canvas text-ink" data-appearance={appearance} dir={language==='ar'?'rtl':'ltr'} lang={language}>{children}</div>
}

function Switcher({choices,current,language}:{choices:WorkspaceChoice[];current:WorkspaceChoice;language:UiLanguage}) {
  const ref=useRef<HTMLDialogElement>(null)
  return <>
    <button type="button" aria-haspopup="dialog" onClick={()=>ref.current?.showModal()} className="flex min-h-[54px] w-full min-w-0 items-center gap-2.5 rounded-lg border border-line bg-panel p-2 text-start hover:bg-soft">
      <InstitutionMark brand={current} small/>
      <span className="min-w-0 flex-1"><b dir="auto" className="block truncate text-sm">{current.name}</b><span className="block truncate text-sm text-muted">{roleName(current.role,language)}</span></span><Icon name="chevron" size={15}/>
    </button>
    <dialog ref={ref} aria-label={ui(language,'تبديل مساحة العمل','Switch workspace')} className="m-auto max-h-[80dvh] w-[min(94vw,480px)] overflow-auto rounded-xl border border-line bg-panel p-4 text-ink backdrop:bg-black/50">
      <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">{ui(language,'مساحات العمل المصرّح بها','Authorized workspaces')}</h2><button aria-label={ui(language,'إغلاق','Close')} className={outline} onClick={()=>ref.current?.close()}><Icon name="close" size={16}/></button></div>
      <div className="space-y-2">{choices.map(choice=><a key={choice.key} aria-current={current.key===choice.key?'page':undefined}
        href={workspaceHref(choice.slug,choice.role,language)} className="flex min-h-14 items-center gap-3 rounded-lg border border-line p-2 hover:bg-soft aria-[current=page]:bg-soft">
        <InstitutionMark brand={choice} small/><span className="min-w-0 flex-1 wrap-anywhere text-sm"><b dir="auto">{choice.name}</b><span className="block text-muted">{roleName(choice.role,language)}</span></span>
        {current.key===choice.key&&<Icon name="check" className="text-accent" size={17}/>}
      </a>)}</div>
    </dialog>
  </>
}

export function WorkspaceShell({brand,choices,language,appearance,name,menu,page,choose,profile,children,signOut,onLanguageChange,onAppearanceChange,demoLabel,unreadCount}:{brand?:WorkspaceChoice;choices?:WorkspaceChoice[];language:UiLanguage;appearance:Appearance;name:string;menu:MenuItem[];page:string;choose:(id:string)=>void;profile?:string;children:ReactNode;signOut:ReactNode;onLanguageChange?:()=>void;onAppearanceChange?:(value:Appearance)=>void;demoLabel?:string;unreadCount?:number}) {
  const drawer=useRef<HTMLDialogElement>(null)
  const heading=useRef<HTMLDivElement>(null)
  const [collapsed,setCollapsed]=useState(false)
  const [localMode,setLocalMode]=useState<Appearance>(appearance)
  const mode=onAppearanceChange?appearance:localMode
  const setMode=onAppearanceChange??setLocalMode
  const t=(ar:string,en:string)=>ui(language,ar,en)
  const current=menu.find(([id])=>id===page)
  function go(id:string){
    drawer.current?.close()
    choose(id)
    requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}))
  }
  function sidebar(compact=false,mobile=false){
    return <div className={`flex min-h-full flex-col bg-panel madar-night:bg-rail ${compact?'gap-4 p-2':'gap-5 p-4'}`}>
      <div className={`flex items-center gap-2.5 ${compact?'madar-night:justify-center':'madar-night:border-b madar-night:border-line madar-night:pb-4'}`}>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#49306f] text-white madar-night:bg-night-mark madar-night:text-night-mark-ink"><Mark/></span>
        {!compact&&<div className="me-auto min-w-0"><b className="block text-lg leading-tight">{t('مَدار','MADAR')}</b><p className="text-sm text-muted">{t('الابتكار المؤسسي','Institutional innovation')}</p></div>}
        {mobile&&<button type="button" className={outline} aria-label={t('إغلاق القائمة','Close navigation')} onClick={()=>drawer.current?.close()}><Icon name="close" size={16}/></button>}
      </div>
      {brand&&choices&&!compact&&<Switcher choices={choices} current={brand} language={language}/>}
      <nav aria-label={t('مساحة العمل','Workspace navigation')} className="space-y-0.5">
        {!compact&&<p className="mb-2 px-2 text-sm font-bold text-muted madar-night:ltr:tracking-wider">{t('مساحة العمل','WORKSPACE')}</p>}
        {menu.map(([id,ar,icon,en],index)=><Fragment key={id}>
          {index>1&&navDividers.has(id)&&<span aria-hidden="true" data-madar-nav-divider="" className="hidden madar-night:block madar-night:h-4 madar-night:bg-[linear-gradient(var(--madar-line),var(--madar-line))] madar-night:bg-size-[100%_1px] madar-night:bg-center madar-night:bg-no-repeat"/>}
          <button onClick={()=>go(id)} title={compact?t(ar,en):undefined} aria-label={t(ar,en)} aria-current={id===page?'page':undefined}
            className={`flex min-h-11 w-full items-center rounded-md text-start text-sm font-semibold madar-night:[&>svg]:shrink-0 ${compact?'justify-center':'gap-2.5 px-2.5'} ${id===page?'bg-soft text-accent madar-night:relative madar-night:bg-selection madar-night:text-ink madar-night:before:absolute madar-night:before:inset-y-2 madar-night:before:start-0 madar-night:before:w-0.75 madar-night:before:rounded-full madar-night:before:bg-accent madar-night:[&>svg]:text-accent':'text-muted hover:bg-soft hover:text-ink madar-night:hover:bg-hover-surface madar-night:active:bg-selection'}`}><Icon name={icon} size={18}/>{!compact&&<span>{t(ar,en)}</span>}</button>
        </Fragment>)}
      </nav>
      {!compact&&<div className="mt-auto border-t border-line pt-4">
        <div className="mb-3 flex min-w-0 items-center gap-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-sm font-bold text-accent">{Array.from(name)[0]||'م'}</span><div className="min-w-0 text-sm"><b dir="auto" className="block truncate">{name}</b>{profile&&<span className="block truncate text-muted">{profile}</span>}</div></div>{signOut}
      </div>}
    </div>
  }
  return <Surface language={language} appearance={mode}>
    <div className={`min-h-dvh lg:grid ${collapsed?'lg:grid-cols-[64px_minmax(0,1fr)]':'lg:grid-cols-[244px_minmax(0,1fr)]'}`}>
      <aside aria-label={t('الشريط الجانبي','Sidebar')} className="sticky top-0 hidden h-dvh overflow-y-auto border-e border-line print:hidden lg:block madar-night:bg-rail">{sidebar(collapsed)}</aside>
      <dialog ref={drawer} aria-label={t('قائمة مساحة العمل','Workspace menu')} className="fixed inset-y-0 start-0 m-0 h-dvh max-h-none w-[min(88vw,320px)] max-w-none overflow-auto border-e border-line bg-panel text-ink backdrop:bg-black/50 lg:hidden">{sidebar(false,true)}</dialog>
      <div className="min-w-0">
        <header className={`border-b border-line bg-panel print:hidden madar-night:bg-chrome ${demoLabel?'sticky top-0 z-10':''}`}>
          <div className="mx-auto flex min-h-16 max-w-[1510px] flex-wrap items-center gap-2 px-3 py-2 sm:px-6">
            <button className={`${outline} lg:hidden`} aria-label={t('فتح القائمة','Open navigation')} onClick={()=>drawer.current?.showModal()}><Icon name="menu" size={18}/></button>
            <button className={`${outline} hidden lg:inline-flex`} aria-label={t('طي الشريط الجانبي','Collapse sidebar')} aria-pressed={collapsed} onClick={()=>setCollapsed(value=>!value)}><Icon name="menu" size={18}/></button>
            <div tabIndex={-1} ref={heading} className="min-w-0 flex-1 text-sm font-semibold outline-none wrap-anywhere"><bdi>{brand?.name??t('مَدار','MADAR')}</bdi><span className="ms-2 hidden text-muted md:inline">/ &nbsp;{current?t(current[1],current[3]):''}</span></div>
            {menu.some(([id])=>id==='notifications')&&<button type="button" className={`${outline} relative min-w-11`} data-notification-bell="" aria-label={unreadCount?`${t('التنبيهات، غير مقروءة','Notifications, unread')}: ${unreadCount}`:t('التنبيهات','Notifications')} title={t('التنبيهات','Notifications')} aria-current={page==='notifications'?'page':undefined} onClick={()=>go('notifications')}>
              <Icon name="bell" size={18}/>{!!unreadCount&&<span aria-hidden="true" className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent"/>}
            </button>}
            <button title={t('المظهر','Appearance')} aria-label={t('المظهر','Appearance')} className={outline} onClick={()=>setMode(mode==='light'?'dark':mode==='dark'?'system':'light')}><Icon name={mode==='dark'?'moon':'sun'} size={17}/><span className="hidden sm:inline">{mode==='dark'?t('داكن','Dark'):mode==='light'?t('فاتح','Light'):t('النظام','System')}</span></button>
            {onLanguageChange?<button type="button" className={outline} onClick={onLanguageChange} lang={language==='ar'?'en':'ar'}>{t('English','العربية')}</button>:brand&&<a className={outline} href={workspaceHref(brand.slug,brand.role,language==='ar'?'en':'ar')} lang={language==='ar'?'en':'ar'}>{t('English','العربية')}</a>}
            {brand&&collapsed&&choices&&<div className="hidden w-56 lg:block"><Switcher choices={choices} current={brand} language={language}/></div>}
          </div>
          {demoLabel&&<p className="border-t border-line bg-soft px-3 py-1.5 text-center text-xs font-bold tracking-wide text-accent madar-night:bg-inset madar-night:text-info">{demoLabel}</p>}
        </header>
        <main id="madar-workspace-main" className="mx-auto min-w-0 max-w-[1510px] space-y-5 px-3 py-5 sm:px-6 sm:py-7">{children}</main>
      </div>
    </div>
  </Surface>
}
