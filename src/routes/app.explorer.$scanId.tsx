import { createFileRoute } from '@tanstack/react-router';
import { DependencyExplorer } from "../components/repolens/Graph";
import { PageHeader } from "../components/repolens/Shared";
export const Route = createFileRoute('/app/explorer/$scanId')({
 head: () => ({ meta: [
 {title: "Dependency explorer — RepoLens"},
 {name: "description", content: "Explore an interactive dependency graph, inspect files, and highlight circular import groups."},
 {property: "og:title", content: "Dependency explorer — RepoLens"},
 {property: "og:description", content: "Explore an interactive dependency graph, inspect files, and highlight circular import groups."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: ExplorerPage,
});
function ExplorerPage(){return <div className="explorer-content"><PageHeader title="Dependency explorer" subtitle="Follow the connections. Understand the architecture."><span className="status">Sample architecture · 20 files</span></PageHeader><DependencyExplorer /></div>}
