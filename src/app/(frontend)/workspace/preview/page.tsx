import WorkspacePreview from '@/components/MadarWorkspacePreview'

export const metadata={title:'MADAR | Preview Mode',robots:{index:false,follow:false}}

export default function PreviewPage() {
  return <WorkspacePreview builtAt={Date.now()}/>
}
