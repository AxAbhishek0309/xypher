import { createFileRoute } from '@tanstack/react-router';
import Auth from "../features/Auth";
export const Route = createFileRoute('/login')({
 head: () => ({ meta: [
 {title: "Sign in — XYPHER"},
 {name: "description", content: "Enter the XYPHER workspace and discover connected codebase intelligence."},
 {property: "og:title", content: "Sign in — XYPHER"},
 {property: "og:description", content: "Enter the XYPHER workspace and discover connected codebase intelligence."},
 {property: "og:type", content: "website"},
 {name: "twitter:card", content: "summary_large_image"},
 ] }),
 component: Auth,
});

