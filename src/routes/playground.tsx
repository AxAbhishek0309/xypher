import { createFileRoute } from '@tanstack/react-router';
import Playground from '../features/Playground';

export const Route = createFileRoute('/playground')({
  head: () => ({
    meta: [
      { title: 'Interactive Playground — XYPHER' },
      {
        name: 'description',
        content:
          'Explore XYPHER codebase dependency visualization modes, dependency matrix, treemap, and cycle analysis using sample repository data.',
      },
      { property: 'og:title', content: 'Interactive Playground — XYPHER' },
      {
        property: 'og:description',
        content:
          'Explore six interactive codebase visualization modes without signing in.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Playground,
});
