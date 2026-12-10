import { createFileRoute } from '@tanstack/react-router';
import { RepositoryDetails } from "../features/Repositories";
export const Route = createFileRoute('/app/repositories/$id')({
 head: () => ({ meta: [
 {title: "Repository details — RepoLens"},
 {name: "description", content: "Inspect repository metadata, architecture health, scan history, and internal dependencies."},
 {property: "og:title", content: "Repository details — RepoLens"},
 {property: "og:description", content: "Inspect repository metadata, architecture health, scan history, and internal dependencies."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Details,
});
function Details(){const {id}=Route.useParams();return <RepositoryDetails id={id}/>}
