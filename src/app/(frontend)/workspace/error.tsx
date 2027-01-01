'use client'

import { SignOut } from '@/components/MadarWorkspace'

export default function WorkspaceError({reset}:{reset:()=>void}) {
  return <main dir="rtl" className="orbit-theme grid min-h-dvh place-items-center bg-canvas p-5 text-ink"><div className="w-full max-w-lg rounded-2xl border border-line bg-panel p-6"><h1 className="text-2xl font-bold">تعذّر تحميل مساحة العمل</h1><p className="mt-2 text-sm text-muted">حاول مرة أخرى أو سجّل الخروج.</p><div className="mt-4 flex flex-wrap gap-3"><button className="min-h-11 rounded-lg bg-soft px-4 text-sm font-bold text-accent" onClick={reset}>إعادة المحاولة</button><SignOut/></div></div></main>
}
