import Editor from '@/components/admin/insights/Editor';
export const metadata = { title: 'Edit insight' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Editor id={(await params).id} />; }
