import NotFound from '@/components/NotFound';

export default function ProblemNotFound() {
  return <NotFound title="This problem isn’t here." text="It may have been removed, or the link is incomplete." action={{ href: '/sirpi/problems', label: 'See all problems' }} />;
}
