import { notFound } from 'next/navigation'
import WorkspacePreview from '@/components/MadarWorkspacePreview'
import { isMadarRole, roles } from '@/lib/madar-roles'
import type { WorkspaceRole } from '@/components/madar-workspace-model'

export const dynamicParams = false
export const metadata={title:'MADAR | Preview Mode',robots:{index:false,follow:false}}

export function generateStaticParams() {
  return roles.map(role=>({role}))
}

const previewRoles={employee:'employee',evaluator:'evaluator',management:'institution-administrator',hr:'hr-administrator'} satisfies Record<(typeof roles)[number],WorkspaceRole>

export default async function PreviewRolePage({params}:{params:Promise<{role:string}>}) {
  const {role}=await params
  if(!isMadarRole(role))notFound()
  return <WorkspacePreview initialRole={previewRoles[role]} builtAt={Date.now()}/>
}
