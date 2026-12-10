import { createFileRoute } from '@tanstack/react-router';
import Repositories from "../features/Repositories";
export const Route = createFileRoute('/app/repositories/')({
 head: () => ({ meta: [
 {title: "Repositories — RepoLens"},
 {name: "description", content: "Manage your sample GitHub repositories and explore their architecture with RepoLens."},
 {property: "og:title", content: "Repositories — RepoLens"},
 {property: "og:description", content: "Manage your sample GitHub repositories and explore their architecture with RepoLens."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Repositories,
});

