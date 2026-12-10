import { createFileRoute } from '@tanstack/react-router';
import Settings from "../features/Settings";
export const Route = createFileRoute('/app/settings')({
 head: () => ({ meta: [
 {title: "Workspace settings — RepoLens"},
 {name: "description", content: "Manage your RepoLens demo profile, preferences, and account settings."},
 {property: "og:title", content: "Workspace settings — RepoLens"},
 {property: "og:description", content: "Manage your RepoLens demo profile, preferences, and account settings."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Settings,
});

