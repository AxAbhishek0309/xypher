import { createFileRoute } from '@tanstack/react-router';
import Overview from "../features/Overview";
export const Route = createFileRoute('/app/')({
 head: () => ({ meta: [
 {title: "Overview — RepoLens"},
 {name: "description", content: "Your repository intelligence at a glance. Explore codebase health, recent scans, and dependencies."},
 {property: "og:title", content: "Overview — RepoLens"},
 {property: "og:description", content: "Your repository intelligence at a glance. Explore codebase health, recent scans, and dependencies."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Overview,
});

