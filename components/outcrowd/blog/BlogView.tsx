// The /blog page body, shared by /blog (all posts) and /blog/topic/<topic> (one topic, pre-rendered per topic so the
// site works as a static export: no ?topic= query to read on a server).
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { data } from '@/components/outcrowd/blog/data';
import GlobalStyles from '@/components/outcrowd/shared/GlobalStyles';
import SiteNav from '@/components/outcrowd/shared/SiteNav';
import Main from '@/components/outcrowd/blog/Main';
import Cta from '@/components/outcrowd/shared/Cta';
import Footer from '@/components/outcrowd/shared/Footer';
import Cookies from '@/components/outcrowd/shared/Cookies';

export default function BlogView({ topic }: { topic?: string }) {
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <div className="page-wrapper">
        <GlobalStyles />
        <SiteNav />
        <Main topic={topic} />
        <Cta />
        <Footer />
        <Cookies />
      </div>
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
