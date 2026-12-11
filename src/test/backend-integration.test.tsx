import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoProvider } from "../components/repolens/Shared";
import Explorer from "../features/Explorer";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );
  return {
    ...actual,
    Link: ({ to, children, ...rest }: any) => (
      <a href={typeof to === "string" ? to : "#"} {...rest}>
        {children}
      </a>
    ),
    useNavigate: () => vi.fn(() => Promise.resolve()),
    useLocation: () => ({ pathname: "/app/explorer/scan-001" }),
  };
});

function renderExplorer(scanId = "scan-001") {
  return render(
    <DemoProvider>
      <Explorer scanId={scanId} />
    </DemoProvider>,
  );
}

describe("Explorer backend integration & fallback states", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("shows explicit unavailable-backend notice and clearly labelled sample data when VITE_API_BASE_URL is unset", () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    renderExplorer();

    expect(screen.getByTestId("backend-unavailable-banner")).toBeInTheDocument();
    expect(screen.getByTestId("explorer-sample-badge")).toHaveTextContent(
      "DEMO REPOSITORY — SAMPLE DATA",
    );
    expect(screen.getByTestId("graph-counts")).toHaveTextContent(
      "28 / 28 files · 41 / 41 dependencies",
    );
  });

  it("renders loading skeleton then real backend graph with truncation warning", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.xypher.test");
    globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes("/scans/scan-live/graph")) {
        return new Response(
          JSON.stringify({
            repository: { id: "r1", name: "real-api-repo", owner: "acme" },
            truncated: true,
            warnings: ["GitHub tree exceeded 10,000 entries and was truncated."],
            graph: {
              nodes: [
                { id: "src/index.ts", path: "src/index.ts", label: "index.ts", category: "entry" },
                { id: "src/client.ts", path: "src/client.ts", label: "client.ts", category: "service" },
              ],
              edges: [{ id: "e-real-1", source: "src/index.ts", target: "src/client.ts" }],
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    renderExplorer("scan-live");

    expect(screen.getByTestId("explorer-loading")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("graph-workspace")).toBeInTheDocument();
    });
    expect(screen.getByTestId("explorer-warning")).toHaveTextContent("GitHub tree exceeded");
    expect(screen.getByTestId("graph-counts")).toHaveTextContent(
      "2 / 2 files · 1 / 1 dependencies",
    );
    expect(screen.queryByTestId("explorer-sample-badge")).not.toBeInTheDocument();
  });

  it("renders empty state when backend returns 0 supported files", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.xypher.test");
    globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes("/scans/scan-empty/graph")) {
        return new Response(
          JSON.stringify({
            repository: { id: "r2", name: "docs-only" },
            graph: { nodes: [], edges: [] },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    renderExplorer("scan-empty");

    await waitFor(() => {
      expect(screen.getByTestId("explorer-empty")).toBeInTheDocument();
    });
    expect(screen.getByText("No supported files found")).toBeInTheDocument();
  });

  it("renders error state on API / rate limit failure without silently showing sample data", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.xypher.test");
    globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes("/scans/scan-err/graph")) {
        return new Response(
          JSON.stringify({ message: "GitHub API rate limit exceeded" }),
          { status: 429, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    renderExplorer("scan-err");

    await waitFor(() => {
      expect(screen.getByTestId("explorer-error")).toBeInTheDocument();
    });
    expect(screen.getByText("GitHub API rate limit reached")).toBeInTheDocument();
    expect(screen.queryByTestId("graph-workspace")).not.toBeInTheDocument();
  });
});
