import { describe, expect, it } from "vitest";
import { sampleGraph, sampleRepository } from "../data/sampleRepo";
import {
  computeEmphasis,
  findCycles,
  getIncoming,
  getOutgoing,
  hiddenNodes,
  matchesSearch,
} from "../services/graphModel";
import {
  forceLayout,
  hierarchicalLayout,
  moduleLayout,
  radialLayout,
  treemapLayout,
} from "../services/graphLayouts";

describe("Sample repository & graph utilities", () => {
  it("contains exactly 28 files and 41 import edges", () => {
    expect(sampleRepository.name).toBe("acme/storefront-web");
    expect(sampleGraph.nodes).toHaveLength(28);
    expect(sampleGraph.edges).toHaveLength(41);
  });

  it("detects both intentional circular dependency chains in the sample repo", () => {
    const cycles = findCycles(sampleGraph);
    expect(cycles).toHaveLength(2);
    expect(cycles[0]?.nodes).toEqual([
      "App.jsx",
      "Router.jsx",
      "Dashboard.jsx",
      "Analytics.jsx",
    ]);
    expect(cycles[1]?.nodes).toEqual(["authService.js", "store.js", "useAuth.js"]);
    expect(cycles[0]?.kind).toBe("simple-cycle");
    expect(cycles[1]?.kind).toBe("simple-cycle");
  });

  it("looks up incoming importers and outgoing imported files accurately", () => {
    expect(getIncoming(sampleGraph, "Button.jsx").sort()).toEqual([
      "Modal.jsx",
      "RepositoryCard.jsx",
      "Sidebar.jsx",
      "Table.jsx",
    ]);
    expect(getOutgoing(sampleGraph, "authService.js")).toEqual(["api.js", "store.js"]);
  });

  it("filters by category, search, and neighborhood focus", () => {
    expect(matchesSearch({ label: "authService.js", path: "src/services/authService.js" }, "services/auth")).toBe(true);
    expect(matchesSearch({ label: "Button.jsx", path: "src/components/ui/Button.jsx" }, "services")).toBe(false);

    const hiddenByCategory = hiddenNodes(sampleGraph, { category: "service" });
    expect(sampleGraph.nodes.length - hiddenByCategory.size).toBe(5);

    const hiddenByFocus = hiddenNodes(sampleGraph, {
      focusId: "api.js",
      direction: "outgoing",
    });
    const visibleFocus = sampleGraph.nodes
      .filter((n) => !hiddenByFocus.has(n.id))
      .map((n) => n.id)
      .sort();
    expect(visibleFocus).toEqual(["api.js", "constants.js"]);
  });

  it("handles self-imports, multiple cycles, strongly connected components, empty graphs, and disconnected nodes", () => {
    expect(findCycles({ nodes: [], edges: [] })).toEqual([]);

    const disconnected = {
      nodes: [
        { id: "a.js", label: "a.js", path: "src/a.js", category: "utility" },
        { id: "b.js", label: "b.js", path: "src/b.js", category: "utility" },
      ],
      edges: [],
    };
    expect(findCycles(disconnected)).toEqual([]);

    const complex = {
      nodes: [
        { id: "self.js", label: "self.js", path: "src/self.js", category: "utility" },
        { id: "a.js", label: "a.js", path: "src/a.js", category: "service" },
        { id: "b.js", label: "b.js", path: "src/b.js", category: "service" },
        { id: "c.js", label: "c.js", path: "src/c.js", category: "service" },
      ],
      edges: [
        { id: "e-self", source: "self.js", target: "self.js" },
        { id: "e1", source: "a.js", target: "b.js" },
        { id: "e2", source: "b.js", target: "c.js" },
        { id: "e3", source: "c.js", target: "a.js" },
        { id: "e4", source: "a.js", target: "c.js" },
      ],
    };
    const cycles = findCycles(complex);
    expect(cycles).toHaveLength(2);
    expect(cycles[0]?.kind).toBe("self-import");
    expect(cycles[0]?.edges).toEqual(["e-self"]);
    expect(cycles[1]?.kind).toBe("strongly-connected-component");
    expect(cycles[1]?.members).toEqual(["a.js", "b.js", "c.js"]);
    expect(cycles[1]?.intraEdges).toEqual(["e1", "e2", "e3", "e4"]);
  });

  it("handles large graphs without stack overflow", () => {
    const count = 3000;
    const nodes = Array.from({ length: count }, (_, i) => ({
      id: `f${i}.js`,
      label: `f${i}.js`,
      path: `src/f${i}.js`,
      category: "utility",
    }));
    const edges = Array.from({ length: count - 1 }, (_, i) => ({
      id: `e${i}`,
      source: `f${i}.js`,
      target: `f${i + 1}.js`,
    }));
    edges.push({ id: "e-back", source: `f${count - 1}.js`, target: "f0.js" });

    const cycles = findCycles({ nodes, edges });
    expect(cycles).toHaveLength(1);
    expect(cycles[0]?.members).toHaveLength(count);
  });

  it("computes emphasis consistently for selection, active cycle, and search", () => {
    const cycles = findCycles(sampleGraph);
    const empSel = computeEmphasis(sampleGraph, { selected: "App.jsx", cycles });
    expect(empSel.incoming.has("main.jsx-App.jsx")).toBe(true);
    expect(empSel.outgoing.has("App.jsx-Router.jsx")).toBe(true);

    const empCycle = computeEmphasis(sampleGraph, {
      activeCycle: cycles[1],
      cycles,
    });
    expect([...(empCycle.nodes ?? [])].sort()).toEqual([
      "authService.js",
      "store.js",
      "useAuth.js",
    ]);

    const empSearch = computeEmphasis(sampleGraph, { search: "Router", cycles });
    expect([...(empSearch.searchMatches ?? [])]).toEqual(["Router.jsx"]);
  });

  it("produces deterministic layouts for all layout modes including treemap", () => {
    const h1 = hierarchicalLayout(sampleGraph, "LR");
    const h2 = hierarchicalLayout(sampleGraph, "LR");
    expect(h1).toEqual(h2);

    const f1 = forceLayout(sampleGraph, { iterations: 80 });
    const f2 = forceLayout(sampleGraph, { iterations: 80 });
    expect(f1).toEqual(f2);

    const r1 = radialLayout(sampleGraph, "App.jsx");
    const r2 = radialLayout(sampleGraph, "App.jsx");
    expect(r1).toEqual(r2);

    const m1 = moduleLayout(sampleGraph, new Set(["src/services"]));
    const m2 = moduleLayout(sampleGraph, new Set(["src/services"]));
    expect(m1).toEqual(m2);

    const t1 = treemapLayout(sampleGraph, { width: 800, height: 500, metric: "connections" });
    const t2 = treemapLayout(sampleGraph, { width: 800, height: 500, metric: "connections" });
    expect(t1.files).toEqual(t2.files);
    expect(t1.totalFiles).toBe(28);
  });
});
