import WorkspaceSurface, { type WorkspaceSearch } from '@/components/MadarWorkspaceSurface'

export default async function WorkspacePage({searchParams}:{searchParams:Promise<WorkspaceSearch>}) {
  return <WorkspaceSurface query={await searchParams}/>
}
