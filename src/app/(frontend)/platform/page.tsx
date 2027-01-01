import { redirect } from 'next/navigation'
import { createPayloadRequest } from 'payload'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { operator } from '@/lib/madar-tenancy'
import PlatformWorkspace from '@/components/MadarPlatformWorkspace'
import { Surface } from '@/components/MadarInstitutionUI'
import { Notice } from '@/components/MadarInstitutionPages'
import { languageOf, ui } from '@/components/madar-workspace-model'

export const metadata={title:'مَدار · Platform administration',robots:{index:false,follow:false}}

export default async function PlatformPage({searchParams}:{searchParams:Promise<{lang?:string}>}) {
  const user=await appAuth.currentUser()
  if(!user)redirect('/login')
  const language=languageOf((await searchParams).lang)
  const payload=await getPayloadClient()
  if(!await operator(await createPayloadRequest({payload,user})))return <Surface language={language}><main className="mx-auto max-w-xl p-6">
    <Notice icon="lock" title={ui(language,'إدارة المنصة غير متاحة لهذا الحساب','Platform administration is not available to this account')}>{ui(language,'إدارة المنصة منفصلة عن مساحة المؤسسة ولوحة المحتوى.','Platform administration is separate from institutional workspaces and CMS administration.')}</Notice>
    <a href="/workspace" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-accent underline">{ui(language,'مساحات العمل','Workspaces')}</a>
  </main></Surface>
  const institutions=await payload.find({collection:'institutions',user,overrideAccess:false,depth:0,limit:100,sort:'name',select:{name:true,slug:true,status:true,createdAt:true}})
  return <PlatformWorkspace language={language} name={user.name} rows={institutions.docs} total={institutions.totalDocs}/>
}
