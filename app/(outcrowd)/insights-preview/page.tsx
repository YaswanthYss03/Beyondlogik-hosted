// The admin editor's live preview (shown in an iframe): the real article layout and styles, fed by postMessage from
// the editor on this same site. It reads nothing from the database.
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { data } from '@/components/outcrowd/blog-post/data';
import PreviewClient from '@/components/outcrowd/insights/PreviewClient';

export const metadata = { title: 'Preview', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <div className="page-wrapper bl-preview-page"><PreviewClient /></div>
    </>
  );
}
