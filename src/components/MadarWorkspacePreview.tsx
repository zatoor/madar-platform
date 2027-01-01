'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import Workspace from './MadarWorkspace'
import { ProjectPreview } from './MadarProjectPreview'
import { inputClass } from './MadarSignIn'
import { roleName, roleNames, ui, type Appearance, type UiLanguage, type WorkspaceRole } from './madar-workspace-model'

const samples=[
  {id:'sample-cedar',name:['نموذج · مركز الأرز','Sample · Cedar Center'],department:['الخدمات','Services'],accent:'#397160',topics:[
    ['تقليص وقت الانتظار','Shorter visitor queues','اقترح طريقة لتقليص وقت انتظار الزوار دون إلغاء الخدمة الحضورية.','Propose a way to reduce visitor waiting times without removing in-person service.'],
    ['استقبال رقمي','Digital check-in','كيف يمكن تبسيط عملية الاستقبال؟','How could the check-in process be simplified?'],
    ['لافتات أوضح','Clearer wayfinding','اقترح تحسينات على اللافتات في المبنى.','Suggest improvements to signs in the building.'],
  ]},
  {id:'sample-dune',name:['نموذج · معهد الكثبان','Sample · Dune Institute'],department:['المرافق','Facilities'],accent:'#987032',topics:[
    ['مختبرات أقل استهلاكًا','Lower-energy labs','صمّم تجربة صغيرة لتقليل استهلاك الكهرباء في المختبرات.','Design a small pilot to reduce electricity use in the labs.'],
    ['إعادة استخدام المعدات','Equipment reuse','اقترح طريقة لمشاركة المعدات غير المستخدمة.','Suggest how teams could share unused equipment.'],
    ['فصول أكثر هدوءًا','Quieter classrooms','حدّد مصادر الضوضاء واقترح تحسينات.','Identify noise sources and suggest improvements.'],
  ]},
] as const
const roles=Object.keys(roleNames) as WorkspaceRole[]
const roleView:Record<WorkspaceRole,ComponentProps<typeof Workspace>['role']>={
  employee:'employee',evaluator:'evaluator','hr-administrator':'hr',
  'department-manager':'management','institution-administrator':'management',
}

export default function WorkspacePreview({initialRole,builtAt}:{initialRole?:WorkspaceRole;builtAt:number}) {
  const [sampleIndex,setSample]=useState(0)
  const [role,setRole]=useState<WorkspaceRole>(initialRole??'institution-administrator')
  const [language,setLanguage]=useState<UiLanguage>('ar')
  const [appearance,setAppearance]=useState<Appearance>('light')
  const [anchor,setAnchor]=useState(builtAt)
  useEffect(()=>{
    setAnchor(Date.now())
    if(new URLSearchParams(window.location.search).get('lang')==='en')setLanguage('en')
  },[])
  const t=(ar:string,en:string)=>ui(language,ar,en)
  function restoreFocus(control:string) {
    requestAnimationFrame(()=>document.getElementById(control)?.focus())
  }
  const sample=samples[sampleIndex]
  const brand={key:`${sample.id}/${role}`,slug:sample.id,role,name:t(sample.name[0],sample.name[1]),accent:sample.accent}
  const departments=[{id:`${sample.id}-dept`,name:t(sample.department[0],sample.department[1])},
    {id:`${sample.id}-dept-2`,name:sampleIndex===0?t('العمليات','Operations'):t('خدمات المختبر','Lab services')}]
  const manager=roleView[role]==='management'
  const deadline=(days:number)=>new Date(anchor+days*86_400_000).toISOString()
  const campaigns=sample.topics.map(([titleAr,titleEn,objectiveAr,objectiveEn],index)=>{
    const owner=departments[index===2?1:0]
    return {id:`${sample.id}-challenge-${index}`,title:t(titleAr,titleEn),objective:t(objectiveAr,objectiveEn),
      department:owner.name,departmentId:owner.id,budget:manager?7500+index*1500:undefined,
      deadline:deadline(index===0?5:-index),open:index===0,closed:index===1}
  })
  const sampleName=t('نموذج','Sample')
  const evaluator={id:`${sample.id}-reviewer`,name:`${sampleName} · ${sampleIndex===0?t('نور حسن','Nour Hasan'):t('عماد صالح','Imad Saleh')}`}
  const employee={id:`${sample.id}-staff`,name:`${sampleName} · ${sampleIndex===0?t('هدى علي','Huda Ali'):t('مها كريم','Maha Karim')}`}
  const colleague={id:`${sample.id}-staff-2`,name:`${sampleName} · ${sampleIndex===0?t('سامي يونس','Sami Yunis'):t('ليلى فهد','Layla Fahd')}`}
  const roster=[
    {...employee,role:'employee' as const,email:`employee@${sample.id}.example`},
    {...colleague,role:'employee' as const,email:`employee2@${sample.id}.example`},
    {...evaluator,role:'evaluator' as const,email:`evaluator@${sample.id}.example`},
  ]
  const titles=sampleIndex===0?[
    ['مواعيد زيارة متدرجة','Staggered visit slots'],['إشعارات قائمة الانتظار','Queue notifications'],['نقطة استقبال موحّدة','Shared welcome desk'],['استقبال بالحجز المسبق','Appointment-first reception'],['ممر خدمة سريع','Express service lane'],['شاشات في كل مكتب','Screens at every desk'],['فرز طلبات الزيارة','Visitor request triage'],
    ['لوحة انتظار للزوار','Visitor waiting dashboard'],['مسار وصول ميسّر','Accessible arrival route'],
    ['تجربة الأكشاك الذاتية','Self-service kiosk pilot'],['أرشفة طلبات الزيارة','Visitor request archiving'],['إعادة تصميم نماذج الاستقبال','Redesigned check-in forms'],['تجميع مواعيد الخدمات','Consolidated service appointments'],['مسار للطلبات الرقمية','Digital request routing'],
  ]:[
    ['مؤقتات إضاءة المختبر','Lab lighting timers'],['رصد الطاقة بعد الدوام','After-hours energy monitoring'],['سجل المعدات المشتركة','Shared equipment register'],['مراجعة استهلاك المختبر','Lab consumption review'],['ضبط تهوية القاعات','Classroom ventilation controls'],['استبدال فوري للأجهزة','Immediate equipment replacement'],['جدولة تشغيل الأجهزة','Equipment operating schedule'],
    ['تجربة مراقبة استهلاك المياه','Water monitoring pilot'],['تدقيق أجهزة القياس','Meter audit'],
    ['تجربة حساسات التهوية','Ventilation sensor pilot'],['سجل فحص المختبر','Lab inspection log'],['إعادة جدولة تنظيف المختبرات','Rescheduled lab cleaning'],['تجميع طلبات الصيانة','Consolidated maintenance requests'],['قائمة فحص الطاقة','Energy audit checklist'],
  ]
  const completionDays:Record<number,number>={4:-42,9:-35,10:-14,11:-9,12:-4}
  const amounts:Record<number,[number|undefined,number|undefined]>=sampleIndex===0?{4:[1000,1500],9:[800,480],10:[350,undefined],11:[0,180],12:[600,930]}:{4:[900,1260],9:[720,500],10:[undefined,420],11:[0,100],12:[550,880]}
  const authorAt=(index:number)=>[9,10,12,13].includes(index)?colleague:employee
  const completionAt=(index:number)=>completionDays[index]===undefined?undefined:deadline(completionDays[index])
  const examples:ComponentProps<typeof Workspace>['ideas']=titles.map(([ar,en],index)=>{
    const title=t(ar,en), owner=index===6?undefined:departments[[9,10,12,13].includes(index)?1:0]
    const challenge=owner===departments[1]?campaigns[2]:campaigns[index%2]
    const approved=index===4||(index>=7&&index<=12)
    const completed=completionDays[index]!==undefined
    const submitted=completed?completionDays[index]-28:-18+index
    const reviewed=completed?completionDays[index]-17:index>=7?-3:-7+index
    const [cost,savings]=amounts[index]??[]
    return {
      id:`${sample.id}-idea-${index}`,title,createdAt:deadline(submitted),department:owner?.name,departmentId:owner?.id,
      challengeId:owner?challenge.id:undefined,challengeTitle:owner?challenge.title:undefined,
      description:t(`المشكلة: يصعب قياس أثر الإجراءات الحالية.\nالحل: تجربة «${title}» مع فريق واحد لمدة شهر.\nالأثر المتوقع: تقليل الوقت أو الاستهلاك بنسبة ١٥٪.\nالموارد: منسق ووقت للتجربة ومتابعة أسبوعية.\nصعوبة التنفيذ: متوسطة.`,`Problem: The impact of the current process is hard to measure.\nProposed solution: Pilot “${title}” with one team for a month.\nExpected benefit: Reduce time or consumption by 15%.\nResources: A coordinator, pilot time, and a weekly review.\nImplementation difficulty: Moderate.`),
      score:[undefined,undefined,74,82,91,53,65,88,84,77,83,86,92][index],reviewedAt:index>=2&&index!==13?deadline(reviewed):undefined,
      recommendation:index>=2?t('ابدأ بقياس خط أساس قبل توسيع التجربة.','Measure a baseline before expanding the pilot.'):undefined,
      assignedEvaluator:index>0?evaluator.id:undefined,evaluatorName:index>0?evaluator.name:undefined,
      decision:approved?'approved':index===5?'declined':undefined,decidedAt:approved||index===5?deadline(completed?completionDays[index]-12:-1):undefined,
      rationale:index===4?t('التجربة حددت وفرًا قابلًا للقياس.','The pilot demonstrated measurable savings.'):approved?t('تم اعتماد تجربة محدودة مع قياس النتائج.','A limited pilot with measured outcomes was approved.'):index===5?t('لم يبرر الأثر تكلفة التنفيذ.','The benefits did not justify the implementation cost.'):undefined,
      completed,savings,cost,rewardApproved:index===11||index===12,rewardApprovedAt:index===11||index===12?deadline(completionDays[index]+2):undefined,
      sampleStage:index===1?'in-progress':index===2?'evaluation-complete':index===6?'improvement':undefined,
      sampleFeedback:index===6?t('أضف تقديرًا للموارد وخطة لقياس النتائج. لا يوجد إجراء متاح من هذا المثال.','Add a resource estimate and a plan to measure outcomes. This example has no live action.'):undefined,
    }
  })
  const ideas=role==='hr-administrator'?examples.filter(i=>i.completed).map(({id,title,decision,completed,savings,cost,rewardApproved,rewardApprovedAt})=>({id,title,decision,completed,savings,cost,rewardApproved,rewardApprovedAt,description:''}))
    :role==='evaluator'?examples.filter(i=>i.assignedEvaluator===evaluator.id&&i.sampleStage!=='improvement').map(({id,title,description,createdAt,score,recommendation,reviewedAt,department,challengeId,sampleStage,decision})=>({id,title,description,createdAt,score,recommendation,reviewedAt,department,challengeLinked:!!challengeId,sampleStage,awaitingManagement:score!=null&&!decision}))
    :role==='employee'?examples.filter((_,index)=>authorAt(index)===employee).map(({assignedEvaluator,evaluatorName,recommendation,...i})=>({...i,submittedBy:employee.name}))
    :role==='department-manager'?examples.filter(i=>i.departmentId===departments[0].id):examples
  const authorizedDepartments=role==='department-manager'?departments.slice(0,1):departments
  const identity=role==='institution-administrator'?roster.map(p=>({id:p.id,name:p.name,email:p.email,locked:true,records:[{id:`${p.id}-membership`,label:t('عضوية افتراضية','Sample membership'),status:'active',restorable:false,action:'membership-status' as const}]})):undefined
  const initialView=initialRole===role&&(manager||role==='employee')?'challenges':undefined
  return <Workspace key={brand.key} preview name={t('مستخدم افتراضي','Sample user')} role={roleView[role]} ideas={ideas} people={manager||role==='hr-administrator'?roster:[]}
    challenges={role==='department-manager'?campaigns.filter(c=>c.departmentId===departments[0].id):manager?campaigns:role==='employee'?campaigns.filter(c=>c.open):[]}
    tenant={{key:brand.key,brand,choices:[],language,role,departments:authorizedDepartments,allowUnowned:role==='institution-administrator',
      identity,evaluators:manager?[evaluator]:[],appearance,englishEnabled:true,aiOptIn:false,initialView}}
    onLanguageChange={()=>setLanguage(language==='ar'?'en':'ar')}
    onAppearanceChange={setAppearance}
    sampleCommunication={{anchor,department:departments[0],author:t('مستخدم المعاينة','Preview user')}}
    sampleOutcomes={role==='evaluator'?undefined:{contributors:[employee,colleague].filter(person=>ideas.some(row=>examples.some((example,index)=>example.id===row.id&&authorAt(index)===person))),
      records:Object.fromEntries(examples.flatMap((row,index)=>ideas.some(i=>i.id===row.id)?[[row.id,{author:authorAt(index).id,completedAt:completionAt(index)}]]:[]))}}
    previewDelivery={role!=='evaluator'?summary=><ProjectPreview summary={summary||role==='hr-administrator'} manager={manager} language={language} anchor={anchor}
      names={[employee.name,t('نموذج · منسق القياس','Sample · Measurement coordinator')]}
      initiatives={examples.flatMap((idea,index)=>[4,7,8].includes(index)&&(role!=='hr-administrator'||idea.completed)?[{id:idea.id,title:[titles[index][0],titles[index][1]],completed:!!idea.completed}]:[])}/>:undefined}
    previewControls={<div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-bold">{t('مؤسسة المعاينة','Sample institution')}<select id="preview-institution" className={inputClass} value={sampleIndex} onChange={e=>{setSample(Number(e.target.value));restoreFocus(e.target.id)}}>{samples.map((item,index)=><option value={index} key={item.id}>{t(item.name[0],item.name[1])}</option>)}</select></label>
      <label className="text-sm font-bold">{t('دور المعاينة','Preview role')}<select id="preview-role" className={inputClass} value={role} onChange={e=>{setRole(e.target.value as WorkspaceRole);restoreFocus(e.target.id)}}>{roles.map(item=><option value={item} key={item}>{roleName(item,language)}</option>)}</select></label>
    </div>}/>
}
