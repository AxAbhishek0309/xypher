import { createFileRoute } from '@tanstack/react-router';
import Auth from "../features/Auth";
export const Route = createFileRoute('/register')({
 head: () => ({ meta: [
 {title: "Get started — RepoLens"},
 {name: "description", content: "Start exploring RepoLens with a sample workspace and interactive repository architecture."},
 {property: "og:title", content: "Get started — RepoLens"},
 {property: "og:description", content: "Start exploring RepoLens with a sample workspace and interactive repository architecture."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Register,
});
function Register(){return <Auth register/>}
