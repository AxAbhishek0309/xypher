// Pure graph-data utilities shared by every visualization mode. No rendering or layout here.
export const CATEGORIES = ['entry', 'page', 'component', 'service', 'utility', 'configuration'];

export const folderOf = (node) =>
  node.path.includes('/') ? node.path.slice(0, node.path.lastIndexOf('/')) : '.';

export const getIncoming = (graph, id) =>
  graph.edges.filter((e) => e.target === id).map((e) => e.source);

export const getOutgoing = (graph, id) =>
  graph.edges.filter((e) => e.source === id).map((e) => e.target);

export function getNeighbors(graph, id, direction = 'all') {
  const ids = new Set([id]);
  graph.edges.forEach((e) => {
    if (e.source === id && direction !== 'incoming') ids.add(e.target);
    if (e.target === id && direction !== 'outgoing') ids.add(e.source);
  });
  return ids;
}

export function degreeMap(graph) {
  const d = new Map(graph.nodes.map((n) => [n.id, 0]));
  graph.edges.forEach((e) => {
    d.set(e.source, (d.get(e.source) ?? 0) + 1);
    d.set(e.target, (d.get(e.target) ?? 0) + 1);
  });
  return d;
}

/**
 * Iterative shortest simple cycle starting and ending at `start` inside `inside`.
 * Returns an array of node IDs `[start, ...]` or null if none found.
 */
function findShortestCycleInScc(start, inside, out) {
  const neighbors = (out.get(start) ?? []).filter((w) => inside.has(w));
  if (neighbors.includes(start)) return [start];

  const parent = new Map();
  const queue = [];
  for (const w of neighbors) {
    if (!parent.has(w)) {
      parent.set(w, start);
      queue.push(w);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const v = queue[head++];
    for (const w of out.get(v) ?? []) {
      if (!inside.has(w)) continue;
      if (w === start) {
        const path = [v];
        let cur = v;
        while (parent.has(cur) && parent.get(cur) !== start) {
          cur = parent.get(cur);
          path.push(cur);
        }
        path.push(start);
        path.reverse();
        return path;
      }
      if (!parent.has(w)) {
        parent.set(w, v);
        queue.push(w);
      }
    }
  }
  return null;
}

/**
 * Strongly connected components (iterative Tarjan's algorithm), returned as cycle entries
 * with a concrete representative simple cycle path, member list, intra-component edges,
 * classification (`self-import`, `simple-cycle`, or `strongly-connected-component`), and severity.
 */
export function findCycles(graph) {
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) return [];

  const out = new Map(graph.nodes.map((n) => [n.id, []]));
  const edgeLookup = new Map();
  graph.edges.forEach((e) => {
    out.get(e.source)?.push(e.target);
    const key = `${e.source}\0${e.target}`;
    if (!edgeLookup.has(key)) edgeLookup.set(key, []);
    edgeLookup.get(key).push(e.id);
  });

  // Iterative Tarjan's SCC to avoid stack overflow on large graphs
  let index = 0;
  const idx = new Map();
  const low = new Map();
  const sccStack = [];
  const onStack = new Set();
  const sccs = [];

  for (const root of graph.nodes) {
    if (idx.has(root.id)) continue;
    const callStack = [{ v: root.id, ni: 0 }];
    idx.set(root.id, index);
    low.set(root.id, index);
    index++;
    sccStack.push(root.id);
    onStack.add(root.id);

    while (callStack.length > 0) {
      const frame = callStack[callStack.length - 1];
      const v = frame.v;
      const neighbors = out.get(v) ?? [];

      if (frame.ni < neighbors.length) {
        const w = neighbors[frame.ni++];
        if (!idx.has(w)) {
          idx.set(w, index);
          low.set(w, index);
          index++;
          sccStack.push(w);
          onStack.add(w);
          callStack.push({ v: w, ni: 0 });
        } else if (onStack.has(w)) {
          low.set(v, Math.min(low.get(v), idx.get(w)));
        }
      } else {
        callStack.pop();
        if (callStack.length > 0) {
          const parent = callStack[callStack.length - 1].v;
          low.set(parent, Math.min(low.get(parent), low.get(v)));
        }
        if (low.get(v) === idx.get(v)) {
          const component = [];
          let w;
          do {
            w = sccStack.pop();
            onStack.delete(w);
            component.push(w);
          } while (w !== v);
          sccs.push(component);
        }
      }
    }
  }

  const order = new Map(graph.nodes.map((n, i) => [n.id, i]));
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));

  return sccs
    .filter((c) => c.length > 1 || (out.get(c[0]) ?? []).includes(c[0]))
    .map((c) => c.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)))
    .sort((a, b) => (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0))
    .map((members, i) => {
      const inside = new Set(members);
      const start = members[0];
      const path = findShortestCycleInScc(start, inside, out) ?? members;

      const edges = [];
      for (let j = 0; j < path.length; j++) {
        const s = path[j];
        const t = path[(j + 1) % path.length];
        const matched = edgeLookup.get(`${s}\0${t}`);
        if (matched && matched.length > 0) {
          edges.push(matched[0]);
        } else {
          edges.push(`${s}-${t}`);
        }
      }

      const intraEdges = graph.edges
        .filter((e) => inside.has(e.source) && inside.has(e.target))
        .map((e) => e.id);

      const modules = [...new Set(members.map((m) => folderOf(byId.get(m))))];
      const isSelfImport = members.length === 1;
      const isSimpleCycle =
        !isSelfImport && path.length === members.length && intraEdges.length === members.length;
      const kind = isSelfImport
        ? 'self-import'
        : isSimpleCycle
          ? 'simple-cycle'
          : 'strongly-connected-component';
      const severity =
        members.length >= 4 || modules.length >= 3
          ? 'high'
          : members.length >= 2
            ? 'medium'
            : 'low';

      return {
        id: `cycle-${i + 1}`,
        nodes: path,
        members,
        edges,
        intraEdges,
        modules,
        kind,
        isSimpleCycle,
        severity,
      };
    });
}

export function matchesSearch(node, search) {
  return (
    !search ||
    node.label.toLowerCase().includes(search.trim().toLowerCase()) ||
    node.path.toLowerCase().includes(search.trim().toLowerCase())
  );
}

/**
 * Hidden node ids for category filtering and neighbourhood focus. Layout positions are never recomputed for these.
 * @param {any} graph
 * @param {{ category?: string, focusId?: string | null, direction?: string }} [options]
 */
export function hiddenNodes(graph, { category = 'all', focusId = null, direction = 'all' } = {}) {
  const focus = focusId ? getNeighbors(graph, focusId, direction) : null;
  return new Set(
    graph.nodes
      .filter(
        (n) => (category !== 'all' && n.category !== category) || (focus && !focus.has(n.id)),
      )
      .map((n) => n.id),
  );
}

/**
 * What to emphasise: a selected file's connections, an active cycle, or search matches.
 * @param {any} graph
 * @param {{ selected?: string | null, direction?: string, activeCycle?: any, showCycles?: boolean, search?: string, cycles?: any[] }} [options]
 */
export function computeEmphasis(
  graph,
  { selected = null, direction = 'all', activeCycle = null, showCycles = false, search = '', cycles = [] } = {},
) {
  const trimmedSearch = search.trim();
  const searchMatches = trimmedSearch
    ? new Set(graph.nodes.filter((n) => matchesSearch(n, trimmedSearch)).map((n) => n.id))
    : null;

  const res = {
    nodes: null,
    incoming: new Set(),
    outgoing: new Set(),
    incomingNodes: new Set(),
    outgoingNodes: new Set(),
    cycleNodes: new Set(),
    cycleEdges: new Set(),
    searchMatches,
  };

  const cyc = activeCycle ? [activeCycle] : showCycles ? cycles : [];
  cyc.forEach((c) => {
    c.members.forEach((id) => res.cycleNodes.add(id));
    (c.intraEdges ?? c.edges).forEach((id) => res.cycleEdges.add(id));
  });

  if (selected) {
    graph.edges.forEach((e) => {
      if (e.target === selected && direction !== 'outgoing') {
        res.incoming.add(e.id);
        res.incomingNodes.add(e.source);
      }
      if (e.source === selected && direction !== 'incoming') {
        res.outgoing.add(e.id);
        res.outgoingNodes.add(e.target);
      }
    });
  }

  if (activeCycle) {
    res.nodes = new Set(activeCycle.members);
    return res;
  }
  if (trimmedSearch) {
    res.nodes = searchMatches;
    return res;
  }
  if (selected) {
    res.nodes = getNeighbors(graph, selected, direction);
    return res;
  }
  return res;
}

export function isValidGraph(g) {
  return (
    !!g &&
    Array.isArray(g.nodes) &&
    Array.isArray(g.edges) &&
    g.nodes.every((n) => n && n.id && n.label && n.path)
  );
}
