import { createFileRoute } from "@tanstack/react-router";
import Landing from "../features/Landing";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "XYPHER — Your codebase, without the blind spots" },
    { name: "description", content: "Discover repository architecture, trace dependencies, and uncover circular imports with XYPHER codebase intelligence." },
    { property: "og:title", content: "XYPHER — Your codebase, without the blind spots" },
    { property: "og:description", content: "Understand your codebase. See how everything connects with an interactive dependency explorer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Landing,
});
