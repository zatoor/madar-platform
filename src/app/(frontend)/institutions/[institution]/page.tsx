import { notFound } from 'next/navigation'
import WorkspaceSurface, { type WorkspaceSearch } from '@/components/MadarWorkspaceSurface'
import { validSlug } from '@/components/madar-workspace-model'

export const metadata={title:'مَدار · Institutional workspace',robots:{index:false,follow:false}}

export default async function InstitutionPage({params,searchParams}:{params:Promise<{institution:string}>;searchParams:Promise<WorkspaceSearch>}) {
  const {institution}=await params
  if(!validSlug(institution))notFound()
  return <WorkspaceSurface slug={institution} query={await searchParams}/>
}
