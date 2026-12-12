import { createFileRoute } from '@tanstack/react-router';
import Auth from "../features/Auth";
export const Route = createFileRoute('/register')({
 head: () => ({ meta: [
 {title: "Get started — XYPHER"},
 {name: "description", content: "Start exploring XYPHER with interactive repository architecture and dependency graphs."},
 {property: "og:title", content: "Get started — XYPHER"},
 {property: "og:description", content: "Start exploring XYPHER with interactive repository architecture and dependency graphs."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Register,
});
function Register(){return <Auth register/>}
