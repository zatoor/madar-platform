import { rewardCandidate } from './madar-outcomes'
import type { IdeaRow } from './MadarIdeaWorkflow'
import type { WorkspaceRole } from './madar-workspace-model'

export type Copy=readonly [ar:string,en:string]
export const categories={
  ideas:{label:['الأفكار','Ideas'],icon:'bulb',tone:'text-accent'},
  challenges:{label:['التحديات','Challenges'],icon:'target',tone:'text-warning'},
  evaluations:{label:['التقييمات','Evaluations'],icon:'review',tone:'text-accent madar-night:text-info'},
  projects:{label:['المشاريع','Projects'],icon:'layers',tone:'text-accent madar-night:text-info'},
  recognition:{label:['التقدير','Recognition'],icon:'trophy',tone:'text-positive'},
  administration:{label:['التحديثات الإدارية','Administrative updates'],icon:'people',tone:'text-accent'},
} as const
export type Category=keyof typeof categories
export type ActivityItem={id:string;category:Category;label:Copy;subject?:string;date?:string;view:string;record?:string;isDue?:boolean}
export type FeedState={status:'ready';items:ActivityItem[]}|{status:'loading'|'error'}
export type Announcement={id:string;title:string;body:string;author:string;date:string;department?:{id:string;name:string};important?:boolean}
export type CommunicationSample={anchor:number;department:{id:string;name:string};author:string}
type CampaignSummary={id:string;title:string;deadline:string;open:boolean;closed?:boolean|null}
type MembershipSummary={records:{id:string;action:string;history?:{at:string;status:string}[]}[]}
const day=86_400_000
const validDate=(date?:string|null)=>date&&Number.isFinite(Date.parse(date))?date:undefined

// Input is the existing scoped workspace projection, never a separate client fetch.
// Only titles, timestamps and record IDs are projected into the feed.
export function workspaceActivity({role,ideas,challenges,identity,now,sample}:{role:WorkspaceRole;ideas:IdeaRow[];challenges:CampaignSummary[];identity?:MembershipSummary[];now?:number;sample?:CommunicationSample}):ActivityItem[]{
  const items:ActivityItem[]=[]
  const manager=role==='department-manager'||role==='institution-administrator'
  for(const i of ideas){
    const add=(code:string,category:Category,label:Copy,view:string,date?:string|null,record=true)=>{
      items.push({id:`${i.id}:${code}`,category,label,subject:i.title,view,record:record?i.id:undefined,date:validDate(date)})
    }
    if(manager||role==='employee'){
      if(validDate(i.createdAt))add('submitted','ideas',role==='employee'?['تم تقديم فكرتك','Your idea was submitted']:['فكرة مقدّمة','Idea submitted'],'ideas',i.createdAt)
      if(i.decision==='approved'||i.decision==='declined'){
        add('decision','ideas',i.decision==='approved'?['تم اعتماد الفكرة','Idea approved']:['لم تُعتمد الفكرة','Idea declined'],'ideas',i.decidedAt)
      }
      if(i.decision==='approved')add('delivery','projects',i.completed?['اكتمل التنفيذ','Delivery completed']:['فكرة معتمدة جاهزة للتنفيذ','Approved idea ready for delivery'],'impact',i.completed?undefined:i.decidedAt)
    }
    if(manager&&i.assignedEvaluator&&i.score==null&&!i.decision)add('assigned','evaluations',['أُسندت الفكرة للتقييم','Idea assigned for evaluation'],'assign',undefined,false)
    if(role==='evaluator'&&i.score==null&&!i.decision)add('assigned','evaluations',['تقييم مسند إليك','Evaluation assigned to you'],'queue')
    if((manager||role==='evaluator')&&validDate(i.reviewedAt)&&i.score!=null)add('review','evaluations',['اكتمل التقييم','Evaluation completed'],role==='evaluator'?'reviewed':'evaluations',i.reviewedAt)
    if((role==='hr-administrator'||role==='employee')&&i.rewardApproved)add('recognition','recognition',['تم اعتماد التقدير','Recognition approved'],role==='hr-administrator'?'paid':'reward',i.rewardApprovedAt,false)
    if(role==='hr-administrator'&&!i.rewardApproved&&i.completed&&i.decision==='approved'&&rewardCandidate(i))add('recognition-pending','recognition',['مراجعة التقدير مطلوبة','Recognition review pending'],'reward',undefined,false)
  }
  if(manager||role==='employee')for(const c of challenges){
    const end=Date.parse(c.deadline)
    if(now!==undefined&&c.open&&end>now&&end-now<=7*day)items.push({id:`${c.id}:deadline`,category:'challenges',label:['الموعد النهائي للتحدي يقترب','Challenge deadline approaching'],subject:c.title,date:c.deadline,view:'challenges',record:c.id,isDue:true})
    if(manager&&c.closed)items.push({id:`${c.id}:closed`,category:'challenges',label:['التحدي مغلق','Challenge closed'],subject:c.title,view:'challenges',record:c.id})
  }
  if(role==='institution-administrator')for(const entry of identity??[])for(const r of entry.records){
    if(r.action!=='membership-status'&&r.action!=='department-assignment-status')continue
    const latest=r.history?.filter(event=>validDate(event.at)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0]
    if(latest)items.push({id:`${r.id}:status`,category:'administration',label:r.action==='membership-status'?['تغيّر مسجّل في حالة عضوية','Membership status update recorded']:['تغيّر مسجّل في تعيين قسم','Department assignment update recorded'],date:latest.at,view:'identity'})
  }
  if(sample){
    const delivery=ideas.find(i=>i.decision==='approved'&&!i.completed)
    if(delivery&&(role==='employee'||manager))items.push({id:`${delivery.id}:sample-task`,category:'projects',label:['مهمة تنفيذ مسندة · مثال','Delivery task assigned · example'],subject:delivery.title,view:'impact',record:delivery.id,date:new Date(sample.anchor-3_600_000).toISOString()})
    const departmentAudience=role==='employee'||manager
    items.push({id:`${sample.department.id}:announcement`,category:'administration',label:departmentAudience?['نُشر إعلان للقسم · مثال','Department announcement published · example']:['نُشر إعلان مؤسسي · مثال','Institution announcement published · example'],view:'communications',record:departmentAudience?'preview-department-announcement':'preview-institution-announcement',date:new Date(sample.anchor-(departmentAudience?24:2)*3_600_000).toISOString()})
  }
  return items.sort((a,b)=>{
    if(a.isDue!==b.isDue)return a.isDue?-1:b.isDue?1:0
    return (b.date?Date.parse(b.date):0)-(a.date?Date.parse(a.date):0)
  })
}
