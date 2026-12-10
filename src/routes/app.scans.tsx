import { createFileRoute } from '@tanstack/react-router';
import Scans from "../features/Scans";
export const Route = createFileRoute('/app/scans')({
 head: () => ({ meta: [
 {title: "Scan history — RepoLens"},
 {name: "description", content: "Review repository scans and compare changes in files, dependencies, and circular imports."},
 {property: "og:title", content: "Scan history — RepoLens"},
 {property: "og:description", content: "Review repository scans and compare changes in files, dependencies, and circular imports."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Scans,
});

