import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { all, chooseScope, eq, idOf, lifecycleContext, own, scopeContext, scopes } from '@/lib/madar-tenancy'
import { sameOriginJSON } from '@/lib/madar-request'

function text(value: unknown, max: number) {
  return typeof value==='string' && value.trim().length<=max ? value.trim() : ''
}
function number(value: unknown, max: number) {
  if(typeof value!=='string'||!value.trim()) return null
  const n=Number(value)
  return Number.isFinite(n)&&n>=0&&n<=max ? n : null
}
const invalid = () => Response.json({error:'راجع الحقول المطلوبة وحاول مرة أخرى.'},{status:400})
const forbidden = () => Response.json({error:'هذا الإجراء غير متاح لدورك.'},{status:403})

export async function POST(request: Request) {
  if(!sameOriginJSON(request)) return forbidden()
  const user=await appAuth.currentUser()
  if(!user) return Response.json({error:'انتهت الجلسة. سجّل الدخول مرة ثانية.'},{status:401})
  const data=await request.json().catch(()=>null)
  const payload=await getPayloadClient()
  try{
    const action=data?.action
    const scope=chooseScope(await scopes(payload,user),data?.scope)
    if(!scope||typeof action!=='string')return forbidden()
    const manager=scope.role==='department-manager'||scope.role==='institution-administrator'
    const opts={user,overrideAccess:false as const,depth:0,context:scopeContext(scope,action)}
    if(action==='membership-status'||action==='role-grant-status'||action==='department-assignment-status'){
      if(scope.role!=='institution-administrator')return forbidden()
      const id=text(data.id,100),status=data.status
      if(!id||Object.keys(data).length!==4||(status!=='active'&&status!=='inactive'))return invalid()
      const collection=action==='membership-status'?'institution-memberships':action==='role-grant-status'?'role-grants':'department-assignments'
      const lifecycle={...opts,context:lifecycleContext(scope)}
      const [record]=(await payload.find({collection,...lifecycle,limit:1,where:all(own(scope.institution),eq('id',id))})).docs
      if(!record)return forbidden()
      await payload.update({collection,id:record.id,...lifecycle,data:{status}})
    }else if(action==='idea'&&scope.role==='employee'){
      const title=text(data.title,120),description=text(data.description,3000),challengeKey=text(data.challenge,100)
      if(!title||!description)return invalid()
      const challenge=challengeKey?(await payload.find({collection:'challenges',...opts,limit:1,where:{id:{equals:challengeKey}}})).docs[0]:undefined
      if(challengeKey&&!challenge)return invalid()
      await payload.create({collection:'ideas',...opts,data:{title,description,institution:scope.institution,owningDepartment:idOf(challenge?.owningDepartment),challenge:challenge?.id}})
    }else if(action==='challenge'&&manager){
      const title=text(data.title,120),objective=text(data.objective,2500),budget=number(data.budget,1000000000)
      const owningDepartment=text(data.owningDepartment,100)||undefined
      if(scope.role==='department-manager'&&!scope.departments.some(d=>d.id===owningDepartment))return forbidden()
      const deadline=text(data.deadline,10), date=new Date(`${deadline}T23:59:59.999Z`)
      if(!title||!objective||budget===null||!/^\d{4}-\d{2}-\d{2}$/.test(deadline)||!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==deadline||date.valueOf()<=Date.now())return invalid()
      await payload.create({collection:'challenges',...opts,data:{title,objective,institution:scope.institution,owningDepartment,budget,deadline:date.toISOString()}})
    }else if(action==='close-challenge'&&manager){
      const id=text(data.id,100)
      if(!id)return invalid()
      const item=(await payload.find({collection:'challenges',...opts,limit:1,where:{id:{equals:id}}})).docs[0]
      if(!item||item.closed)return invalid()
      await payload.update({collection:'challenges',id:item.id,...opts,data:{closed:true}})
    }else if((action==='evaluate'&&scope.role==='evaluator')||(['decide','complete','assign-evaluator'].includes(action)&&manager)||(action==='reward'&&scope.role==='hr-administrator')){
      const key=text(data.id,100)
      if(!key)return invalid()
      const item=(await payload.find({collection:'ideas',...opts,limit:1,where:{id:{equals:key}}})).docs[0]
      if(!item)return invalid()
      const args={collection:'ideas' as const,id:item.id,...opts}
      if(action==='assign-evaluator'){
        const evaluator=text(data.evaluator,100)
        if(!evaluator)return invalid()
        await payload.update({...args,data:{assignedEvaluator:evaluator}})
      }else if(action==='evaluate'){
        const score=number(data.score,100),recommendation=text(data.recommendation,1500)
        if(score===null||!Number.isInteger(score)||!recommendation)return invalid()
        await payload.update({...args,data:{score,recommendation}})
      }else if(action==='decide'){
        const decision=data.decision,rationale=text(data.rationale,1500)
        if(!rationale||(decision!=='approved'&&decision!=='declined'))return invalid()
        await payload.update({...args,data:{decision,rationale}})
      }else if(action==='complete'){
        const cost=number(data.cost,1000000000),savings=number(data.savings,1000000000)
        if(cost===null||savings===null)return invalid()
        await payload.update({...args,data:{cost,savings,completed:true}})
      }else{
        await payload.update({...args,data:{rewardApproved:true}})
      }
    }else{return forbidden()}
    return Response.json({ok:true})
  }catch{
    return Response.json({error:'تعذّر حفظ الطلب. قد تكون الحالة تغيّرت أو البيانات مستخدمة مسبقًا.'},{status:400})
  }
}
