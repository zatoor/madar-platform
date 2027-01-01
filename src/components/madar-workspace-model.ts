export type WorkspaceRole='employee'|'evaluator'|'department-manager'|'institution-administrator'|'hr-administrator'
export type UiLanguage='ar'|'en'
export type Appearance='light'|'dark'|'system'
export type Brand={name:string;logo?:string|null;primary?:string|null;accent?:string|null}
export type WorkspaceChoice=Brand & {key:string;slug:string;role:WorkspaceRole}
export type MenuItem=[id:string,ar:string,icon:string,en:string]

export const languageOf=(value:unknown):UiLanguage=>value==='en'?'en':'ar'
export const ui=(language:UiLanguage,ar:string,en:string)=>language==='en'?en:ar
export const roleNames:Record<WorkspaceRole,[string,string]>={
  employee:['موظف','Employee'],evaluator:['مُقيّم','Evaluator'],'department-manager':['مدير قسم','Department manager'],
  'institution-administrator':['مسؤول المؤسسة','Institution administrator'],'hr-administrator':['مسؤول الموارد البشرية','HR administrator'],
}
export const roleName=(role:WorkspaceRole,language:UiLanguage)=>ui(language,...roleNames[role])
export const validSlug=(slug:string)=>/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,159}$/u.test(slug)
export function workspaceHref(slug:string, role?:WorkspaceRole, language?:UiLanguage) {
  const params=new URLSearchParams()
  if(role)params.set('role',role)
  if(language)params.set('lang',language)
  return `/institutions/${encodeURIComponent(slug)}${params.size?`?${params}`:''}`
}
export function viewForRole(role:WorkspaceRole,value:unknown) {
  return typeof value==='string'&&(roleNavigation[role].some(([id])=>id===value)||
    (value==='challenge'&&(role==='department-manager'||role==='institution-administrator')))?value:'home'
}

const catalog={
  home:['home','نظرة عامة','dashboard','Overview'],
  identity:['identity','الموظفون والعضويات','people','Employees & memberships'],
  invitations:['invitations','الدعوات','plus','Invitations'],
  departments:['departments','الأقسام','layers','Departments'],
  challenges:['challenges','التحديات','target','Challenges'],
  ideas:['ideas','الأفكار والمقترحات','bulb','Ideas & submissions'],
  assign:['assign','إسناد التقييم','people','Assign evaluations'],
  evaluations:['evaluations','لوحة التقييم','matrix','Evaluation dashboard'],
  queue:['queue','قائمة التقييم','review','Evaluation queue'],
  reviewed:['reviewed','التقييمات المقدّمة','check','Submitted evaluations'],
  awaiting:['awaiting','بانتظار القرار','clock','Awaiting decision'],
  decide:['queue','القرارات المطلوبة','review','Decisions'],
  impact:['impact','المشاريع والتنفيذ','layers','Projects & delivery'],
  reports:['reports','التقارير والتحليلات','matrix','Reports & analytics'],
  departmentPerformance:['department-performance','أداء الأقسام','layers','Department performance'],
  history:['history','سجل الابتكار الشخصي','clock','My innovation history'],
  reward:['reward','المكافآت والتقدير','trophy','Rewards & recognition'],
  paid:['paid','المكافآت المعتمدة','check','Approved rewards'],
  settings:['settings','إعدادات المؤسسة','settings','Institution settings'],
  profile:['profile','الحساب والملف الشخصي','user','Account & profile'],
  idea:['idea','تقديم فكرة','plus','Submit an idea'],
  ownIdeas:['ideas','أفكاري','bulb','My ideas'],
  people:['people','دليل الموظفين','people','Employee directory'],
  activity:['audit','سجل النشاط','clock','Activity'],
  notifications:['notifications','التنبيهات','bell','Notifications'],
  communications:['communications','التواصل الداخلي','people','Internal communication'],
  assistant:['assistant','مساعد مَدار','spark','MADAR assistant'],
  finance:['finance','النتائج المالية','wallet','Financial outcomes'],
} satisfies Record<string,MenuItem>

export const roleNavigation:Record<WorkspaceRole,MenuItem[]>={
  'institution-administrator':[catalog.home,catalog.identity,catalog.departments,catalog.challenges,catalog.ideas,catalog.evaluations,catalog.assign,catalog.decide,catalog.impact,catalog.reports,catalog.finance,catalog.departmentPerformance,catalog.reward,catalog.settings,catalog.profile,catalog.invitations,catalog.activity,catalog.notifications,catalog.communications,catalog.assistant],
  'department-manager':[catalog.home,catalog.departments,catalog.people,catalog.challenges,catalog.ideas,catalog.evaluations,catalog.assign,catalog.decide,catalog.impact,catalog.reports,catalog.finance,catalog.departmentPerformance,catalog.activity,catalog.notifications,catalog.communications,catalog.profile,catalog.assistant],
  employee:[catalog.home,catalog.challenges,catalog.idea,catalog.ownIdeas,catalog.history,catalog.impact,catalog.reward,catalog.notifications,catalog.communications,catalog.profile,catalog.assistant],
  evaluator:[catalog.home,catalog.evaluations,catalog.queue,catalog.reviewed,catalog.awaiting,catalog.activity,catalog.notifications,catalog.communications,catalog.profile,catalog.assistant],
  'hr-administrator':[catalog.home,catalog.people,catalog.reward,catalog.paid,catalog.reports,catalog.activity,catalog.notifications,catalog.communications,catalog.profile,catalog.assistant],
}

export function validColor(value?:string|null) {
  return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:undefined
}
