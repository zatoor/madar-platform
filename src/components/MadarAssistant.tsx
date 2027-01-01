'use client'

import {useState} from 'react'
import {Icon} from './MadarVisuals'
import type {MadarRole} from '@/lib/madar-roles'

type Document = {title:string; description:string}
const prompts = {
  employee:'كيف أحوّل هذه الفكرة إلى تجربة قابلة للقياس؟',
  evaluator:'ما أسئلة التحقق من الجدوى والمخاطر؟',
  management:'ما مؤشرات النجاح ومتطلبات التنفيذ؟',
  hr:'ما خطوات المراجعة قبل الاعتماد وفق سياسة المؤسسة؟',
}
const hints:Record<string,string> = {
  account:'تحقّق من طلب إنشاء الحساب والدور المعتمد. لا تضع بيانات الدخول في المساعد.',
  people:'طابق الأدوار مع المهام المعتمدة. لا تستخدم أسماء الموظفين أو عناوين البريد هنا.',
  reward:'تحقّق من اكتمال التنفيذ وصافي الوفر. اعتماد المكافأة لا يعني صرفها.',
  paid:'طابق تاريخ الاعتماد مع السجل المالي قبل تأكيد أي دفعة.',
  challenge:'حدّد نطاق التحدي والجهة المستفيدة والميزانية ومعيار النجاح قبل الإطلاق.',
  challenges:'راجع نطاق التحدي وتاريخ الإغلاق والنتيجة المتوقعة قبل المتابعة.',
  audit:'قارن تسلسل التقييم والقرار والاعتماد بالتواريخ المسجّلة.',
  finance:'قارن التكلفة والوفورات للفترة نفسها. صافي الوفر يساوي الوفورات ناقص التكلفة.',
  impact:'حدّد خط الأساس وقارن النتيجة الفعلية بالمستهدف بعد التنفيذ.',
  reports:'هذه الأعداد تخص السجلات المعروضة، وليست بالضرورة إجمالي سجلات المؤسسة.',
  priorities:'الترتيب مبني على الدرجات المسجّلة فقط. راجع الأدلة والمخاطر قبل المفاضلة.',
  reviewed:'راجع اتساق التوصيات مع الأدلة ووضوح مبررات التقييم.',
  awaiting:'اكتمل التقييم. اتّخاذ القرار من صلاحية الإدارة فقط.',
}

const reviewSteps = {
  employee:['حدّدت المشكلة والفئة المتأثرة بها.','شرحت الحل وكيفية اختباره.','حدّدت مؤشرًا لقياس الأثر وأزلت ما يكشف هويتي.'],
  evaluator:['راجعت الأدلة دون محاولة تحديد صاحب الفكرة.','قارنت الأثر المتوقع بالموارد والمخاطر.','وثّقت مبررات الدرجة والتوصية.'],
  management:['راجعت التوصية والأدلة المتاحة.','حدّدت متطلبات التنفيذ ومؤشر النجاح.','وثّقت مبررات القرار ومسؤول المتابعة.'],
  hr:['راجعت اكتمال التنفيذ ومصدر بيانات الوفر.','طابقت الطلب مع سياسة المكافآت المعتمدة.','تحقّقت من عدم تكرار الاعتماد.'],
}
const accountSteps=['تحقّقت من طلب إنشاء الحساب.','راجعت القسم والدور وفق الصلاحيات المطلوبة.','حدّدت قناة آمنة لتسليم بيانات الدخول.']
const challengeSteps=['حدّدت نطاق المشكلة والفرق المعنية.','حدّدت الميزانية والموعد النهائي.','وضّحت معايير تقييم الحلول.']

// Rank only the current user's visible documents using TF-IDF cosine similarity.
function related(text:string, docs:Document[]) {
  const tokens = (s:string) => s.toLowerCase().replace(/[ً-ٟـ]/g,'').replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').split(/[^\p{L}\d]+/u).map(w=>w.replace(/^(وال|ال)/,'')).filter(w=>w.length>2 && !['هذه','الى','على','كيف','بين','التي','قبل'].includes(w))
  const frequency = new Map<string,number>()
  const rows = [text,...docs.map(d=>`${d.title} ${d.description}`)].map(str=>{
    const counts = new Map<string,number>()
    for(const w of tokens(str)) counts.set(w,(counts.get(w)??0)+1)
    for(const w of counts.keys()) frequency.set(w,(frequency.get(w)??0)+1)
    return counts
  })
  const [query,...vectors] = rows.map(row=>{
    const v = new Map<string,number>()
    for(const [w,n] of row) v.set(w,(1+Math.log(n))*(1+Math.log(rows.length/(frequency.get(w)??1))))
    const length = Math.hypot(...v.values())||1
    for(const [w,x] of v) v.set(w,x/length)
    return v
  })
  return vectors.map((v,i)=>({doc:docs[i],score:[...v].reduce((sum,[w,x])=>sum+x*(query.get(w)??0),0)})).filter(x=>x.score>0.05).sort((a,b)=>b.score-a.score).slice(0,3)
}

export function MadarAssistant({role,tab,preview,aiConfigured,docs,summary,compose,scope}:{role:MadarRole;tab:string;preview:boolean;aiConfigured:boolean;docs:Document[];summary:string;compose:(text:string)=>void;scope?:string}) {
  const canGenerate=aiConfigured&&!preview
  const [mode,setMode]=useState<'local'|'generate'>('local')
  const [query,setQuery]=useState('')
  const [checked,setChecked]=useState<number[]>([])
  const [text,setText]=useState('')
  const accounts=tab==='people'||tab==='account'
  const challenge=role==='management'&&(tab==='challenge'||tab==='challenges')
  const steps=accounts?accountSteps:challenge?challengeSteps:reviewSteps[role]
  const template=accounts?'اقترح قائمة تحقق لإنشاء حساب بأقل الصلاحيات اللازمة، دون طلب بيانات شخصية.':challenge?'ساعدني على تحديد نطاق التحدي ومعيار نجاح قابل للقياس.':prompts[role]
  function edit(value:string){setText(value);setConsent(false);setResult('');setError('')}

  const [result,setResult]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [matches,setMatches]=useState<ReturnType<typeof related>|null>(null)
  const [consent,setConsent]=useState(false)
  const hint=hints[tab]??prompts[role]
  async function ask(){
    if(!canGenerate||!consent||busy)return
    setBusy(true);setError('');setResult('')
    try {
      const response=await fetch('/workspace/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,consent,scope})})
      const data=await response.json()
      if(response.ok)setResult(data.answer)
      else setError(data.error)
    } catch {setError('تعذّر الاتصال بالخدمة.')}
    finally {setBusy(false);setConsent(false)}
  }
  return <details open={tab==='assistant'} className="group rounded-xl border border-accent/30 bg-panel px-4 text-sm print:hidden">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-md bg-soft text-accent"><Icon name="spark"/></span>
      <b className="text-accent">مساعد مَدار</b><span className="hidden flex-1 leading-6 text-muted md:block">{hint}</span>
      <span className="ms-auto rounded-md bg-soft px-2 py-1 text-xs font-semibold text-accent">{canGenerate?'توليد مهيّأ':'أدوات محلية'}</span>
      <Icon name="chevron" className="transition group-open:rotate-180"/>
    </summary>
    <div className="space-y-3 border-t border-accent/15 py-4 leading-6">
      <p className="md:hidden">{hint}</p><p className="font-semibold">{summary}</p>
      <div className="flex gap-1 border-b border-line">
        {(['local','generate'] as const).map(id=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>{setMode(id);setConsent(false)}} className={`border-b-2 px-3 py-2.5 font-semibold ${mode===id?'border-accent text-accent':'border-transparent text-muted'}`}>{id==='local'?'مراجعة محلية':'الذكاء الاصطناعي التوليدي'}</button>)}
      </div>
      {mode==='local'?<>
        <div className="grid gap-5 lg:grid-cols-2">
          <fieldset className="space-y-2">
            <legend className="mb-2 font-semibold">{accounts?'مراجعة الحسابات':challenge?'إعداد التحدي':role==='hr'?'مراجعة المكافآت':role==='employee'?'جاهزية الفكرة':role==='evaluator'?'مراجعة التقييم':'مراجعة القرار'} · {checked.length} من {steps.length}</legend>
            {steps.map((step,index)=><label key={step} className="flex items-start gap-2 text-muted"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={checked.includes(index)} onChange={e=>setChecked(e.target.checked?[...checked,index]:checked.filter(n=>n!==index))}/>{step}</label>)}
            <p className="text-xs text-muted">للتذكير فقط، لا تُحفظ الاختيارات ولا تنفّذ أي إجراء.</p>
          </fieldset>
          <div className="space-y-2">
            <label className="block font-semibold">البحث عن أفكار مشابهة
              <textarea maxLength={1500} value={query} onChange={e=>{setQuery(e.target.value);setMatches(null)}} className="mt-2 block w-full rounded-lg border border-line bg-canvas p-3 font-normal" placeholder="مثال: أتمتة الموافقات"/>
            </label>
            <button type="button" disabled={!query.trim()} onClick={()=>setMatches(related(query,docs))} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-soft px-4 font-semibold text-accent disabled:opacity-50"><Icon name="search" size={17}/>تحليل التشابه محليًا</button>
          </div>
        </div>
      {matches&&<div aria-live="polite" className="space-y-2 rounded-xl bg-panel p-3">
        <b>{matches.length?'الأقرب نصيًا ضمن السجلات المتاحة لك':'لم نجد تشابهًا نصيًا واضحًا في السجلات المتاحة.'}</b>
        {matches.map(({doc},i)=><p key={i}><strong>{doc.title}</strong> · {doc.description.slice(0,160)}</p>)}
        <p className="text-muted">تشابه الكلمات لا يثبت تكرار الفكرة.</p>
      </div>}
      </>:<>
        <p className="text-muted">{preview?'المعاينة لا تتصل بخدمة خارجية. هذا مثال على طلب يناسب دورك.':canGenerate?'أرسل طلبًا للمساعدة فقط. لن تُرفق سجلات العمل أو نتائج البحث المحلي.':'لم تفعّل المؤسسة خدمة التوليد بعد. تواصل مع مسؤول النظام لتفعيلها.'}</p>
        <div className="rounded-lg border border-line bg-canvas p-3"><b className="text-accent">طلب مقترح</b><p>{template}</p>
          {canGenerate&&<button type="button" disabled={busy||text.length+template.length+1>1500} onClick={()=>edit([text,template].filter(Boolean).join('\n'))} className="mt-2 font-semibold text-accent hover:underline">إضافة إلى الطلب</button>}
        </div>
        {canGenerate&&<>
        <label className="block">النص المراد إرساله إلى OpenAI
          <textarea maxLength={1500} disabled={busy} value={text} onChange={e=>edit(e.target.value)} className="mt-2 block w-full rounded-lg border border-line bg-canvas p-3" placeholder="اكتب طلبًا دون أسماء أو معلومات سرية"/>
        </label>
        <label className="flex items-start gap-2"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={consent} onChange={e=>setConsent(e.target.checked)}/>أؤكد أن سياسة المؤسسة تسمح بإرسال النص أعلاه إلى OpenAI وأنه لا يحتوي على معلومات سرية أو شخصية.</label>
        <button type="button" disabled={!text.trim()||busy||!consent} onClick={ask} className="min-h-11 rounded-xl bg-[#422481] px-4 font-bold text-[#f8f1ff] disabled:opacity-50 madar-night:bg-(--madar-cta) madar-night:text-(--madar-on-cta) madar-night:hover:brightness-110">{busy?'جارٍ إعداد الاقتراح…':'طلب اقتراح بالذكاء الاصطناعي'}</button>
        {error&&<p role="alert" className="text-warning">{error}</p>}
        {result&&<div role="status" className="rounded-xl bg-panel p-4"><b>اقتراح للمراجعة البشرية فقط</b><p className="mt-2 whitespace-pre-wrap wrap-anywhere">{result}</p>
          {role==='employee'&&tab!=='idea'&&result.length<=3000&&<button type="button" className="mt-3 font-bold text-accent" onClick={()=>compose(result)}>فتح الاقتراح كمسودة فكرة</button>}
        </div>}
        </>}
      </>}
    </div>
  </details>
}
