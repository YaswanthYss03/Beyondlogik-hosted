import NotFound from '@/components/NotFound';

export default function ArticleNotFound() {
  return <NotFound title="This article isn’t here." text="It may have been renamed or taken down." action={{ href: '/insights', label: 'See all insights' }} />;
}
