import type { IdeaRow } from './MadarIdeaWorkflow'

export const isCompleted=(row:IdeaRow)=>row.decision==='approved'&&row.completed===true
const amount=(value:number|null|undefined)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null
export function financial(row:IdeaRow) {
  const cost=isCompleted(row)?amount(row.cost):null
  const savings=isCompleted(row)?amount(row.savings):null
  const net=cost!==null&&savings!==null?savings-cost:null
  const roi=cost!==null&&cost>0&&net!==null?net/cost*100:null
  return {cost,savings,net,roi}
}
export const rewardCandidate=(row:IdeaRow)=>(financial(row).net??-1)>0
export function summarize(rows:IdeaRow[]) {
  const approved=rows.filter(row=>row.decision==='approved').length
  const completed=rows.filter(isCompleted)
  const figures=completed.map(financial)
  const costs=figures.flatMap(row=>row.cost===null?[]:[row.cost])
  const savings=figures.flatMap(row=>row.savings===null?[]:[row.savings])
  const paired=figures.filter(row=>row.net!==null)
  const eligible=paired.filter(row=>row.roi!==null)
  const sum=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0):null
  const roiCost=sum(eligible.map(row=>row.cost!))
  const roiSavings=sum(eligible.map(row=>row.savings!))
  const roi=roiCost!==null&&roiCost>0&&roiSavings!==null?(roiSavings-roiCost)/roiCost*100:null
  return {submitted:rows.length,approved,rejected:rows.filter(row=>row.decision==='declined').length,completed:completed.length,awaiting:approved-completed.length,
    cost:sum(costs),savings:sum(savings),net:sum(paired.map(row=>row.net!)),roi,roiCost,roiSavings,
    costCount:costs.length,savingsCount:savings.length,paired:paired.length,roiCount:eligible.length,incomplete:completed.length-paired.length,
    noAmounts:figures.filter(row=>row.cost===null&&row.savings===null).length,zeroCost:figures.filter(row=>row.cost===0).length}
}

export type SampleOutcomes={
  contributors:{id:string;name:string}[]
  records:Record<string,{author:string;completedAt?:string}>
}
