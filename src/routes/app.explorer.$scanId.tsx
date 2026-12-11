import { createFileRoute } from '@tanstack/react-router';
import Explorer from '../features/Explorer';

export const Route = createFileRoute('/app/explorer/$scanId')({
  head: () => ({
    meta: [
      { title: 'Dependency explorer — XYPHER' },
      {
        name: 'description',
        content:
          'Explore an interactive dependency graph, inspect files, and highlight circular import groups.',
      },
      { property: 'og:title', content: 'Dependency explorer — XYPHER' },
      {
        property: 'og:description',
        content:
          'Explore an interactive dependency graph, inspect files, and highlight circular import groups.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: ExplorerPage,
});

function ExplorerPage() {
  const { scanId } = Route.useParams();
  return <Explorer scanId={scanId} />;
}
