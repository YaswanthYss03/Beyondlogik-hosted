import UserDetail from '@/components/admin/sirpi/UserDetail';
export const metadata = { title: 'Sirpi participant' };
export default async function Page({ params }: { params: Promise<{ uid: string }> }) {
  return <UserDetail uid={decodeURIComponent((await params).uid)} />;
}
