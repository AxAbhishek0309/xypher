// Deterministic layout calculations. Same graph + options always returns the same positions.
import dagre from '@dagrejs/dagre';
import { degreeMap, folderOf, getIncoming, getOutgoing } from './graphModel';

export const NODE_W = 190;
export const NODE_H = 64;

export function hierarchicalLayout(graph, direction = 'LR') {
  if (!graph.nodes.length) return {};
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 34, ranksep: 90 });
  graph.nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }));
  graph.edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return Object.fromEntries(
    graph.nodes.map((n) => {
      const p = g.node(n.id);
      return [n.id, { x: p.x - NODE_W / 2, y: p.y - NODE_H / 2 }];
    }),
  );
}

export const networkSize = (degree) => 28 + Math.min(degree, 12) * 5;

/** Fruchterman–Reingold with a fixed seed layout (circle) and fixed iteration count — no randomness. */
export function forceLayout(graph, { iterations = 400, k = 150 } = {}) {
  const n = graph.nodes.length;
  if (!n) return {};
  const deg = degreeMap(graph);
  const pos = graph.nodes.map((node, i) => {
    const a = (2 * Math.PI * i) / n;
    const r = (k * Math.sqrt(n)) / 2;
    return { id: node.id, x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
  const at = new Map(pos.map((p, i) => [p.id, i]));
  let t = k * 2;
  for (let it = 0; it < iterations; it++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        const d = Math.hypot(dx, dy) || 0.01;
        const f = (k * k) / d;
        dx /= d;
        dy /= d;
        disp[i].x += dx * f;
        disp[i].y += dy * f;
        disp[j].x -= dx * f;
        disp[j].y -= dy * f;
      }
    graph.edges.forEach((e) => {
      const i = at.get(e.source);
      const j = at.get(e.target);
      if (i === undefined || j === undefined || i === j) return;
      let dx = pos[i].x - pos[j].x;
      let dy = pos[i].y - pos[j].y;
      const d = Math.hypot(dx, dy) || 0.01;
      const f = (d * d) / k;
      dx /= d;
      dy /= d;
      disp[i].x -= dx * f;
      disp[i].y -= dy * f;
      disp[j].x += dx * f;
      disp[j].y += dy * f;
    });
    pos.forEach((p, i) => {
      disp[i].x -= p.x * 0.02;
      disp[i].y -= p.y * 0.02;
      const d = Math.hypot(disp[i].x, disp[i].y) || 0.01;
      const m = Math.min(d, t);
      p.x += (disp[i].x / d) * m;
      p.y += (disp[i].y / d) * m;
    });
    t = Math.max(t * 0.985, 1);
  }
  return Object.fromEntries(
    pos.map((p) => {
      const s = networkSize(deg.get(p.id) ?? 0);
      return [p.id, { x: Math.round(p.x - s / 2), y: Math.round(p.y - s / 2) }];
    }),
  );
}

/** Breadth-first rings around a root (connections in either direction). Unreachable files sit on an outer ring. */
export function radialLayout(graph, rootId, { ring = 260 } = {}) {
  const adj = new Map(graph.nodes.map((n) => [n.id, []]));
  graph.edges.forEach((e) => {
    adj.get(e.source)?.push(e.target);
    adj.get(e.target)?.push(e.source);
  });
  const root = adj.has(rootId) ? rootId : graph.nodes[0]?.id;
  if (!root) return { positions: {}, levels: {} };
  const level = new Map([[root, 0]]);
  const parent = new Map();
  const queue = [root];
  while (queue.length) {
    const v = queue.shift();
    for (const w of adj.get(v) ?? []) {
      if (!level.has(w)) {
        level.set(w, level.get(v) + 1);
        parent.set(w, v);
        queue.push(w);
      }
    }
  }
  const max = Math.max(...level.values());
  graph.nodes.forEach((n) => {
    if (!level.has(n.id)) level.set(n.id, max + 1);
  });
  const angle = new Map([[root, 0]]);
  const positions = { [root]: { x: -NODE_W / 2, y: -NODE_H / 2 } };
  const order = new Map(graph.nodes.map((n, i) => [n.id, i]));
  for (let l = 1; l <= max + 1; l++) {
    const ring_ = graph.nodes
      .map((n) => n.id)
      .filter((id) => level.get(id) === l)
      .sort(
        (a, b) =>
          (angle.get(parent.get(a)) ?? 0) - (angle.get(parent.get(b)) ?? 0) ||
          order.get(a) - order.get(b),
      );
    const r = l * ring * Math.max(1, ring_.length / (10 * l));
    ring_.forEach((id, i) => {
      const a = (2 * Math.PI * i) / ring_.length - Math.PI / 2;
      angle.set(id, a);
      positions[id] = {
        x: Math.round(Math.cos(a) * r - NODE_W / 2),
        y: Math.round(Math.sin(a) * r - NODE_H / 2),
      };
    });
  }
  return { positions, levels: Object.fromEntries(level) };
}

export const MODULE_CHILD = { w: 180, h: 46, gap: 10, pad: 14, head: 46 };

/** Folder groups laid out hierarchically; expanded groups contain their files in a grid. */
export function moduleLayout(graph, expanded) {
  if (!graph.nodes.length) return { modules: [], edges: [] };
  const groups = [];
  const byFolder = new Map();
  graph.nodes.forEach((n) => {
    const f = folderOf(n);
    if (!byFolder.has(f)) {
      byFolder.set(f, []);
      groups.push(f);
    }
    byFolder.get(f).push(n);
  });
  const size = (f) => {
    if (!expanded.has(f)) return { w: 210, h: 74 };
    const c = byFolder.get(f).length;
    const cols = Math.min(2, c);
    const rows = Math.ceil(c / cols);
    return {
      w: MODULE_CHILD.pad * 2 + cols * MODULE_CHILD.w + (cols - 1) * MODULE_CHILD.gap,
      h:
        MODULE_CHILD.head +
        rows * (MODULE_CHILD.h + MODULE_CHILD.gap) +
        MODULE_CHILD.pad -
        MODULE_CHILD.gap,
    };
  };
  const folderOfId = new Map(graph.nodes.map((n) => [n.id, folderOf(n)]));
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', nodesep: 40, ranksep: 110 });
  groups.forEach((f) => {
    const s = size(f);
    g.setNode(f, { width: s.w, height: s.h });
  });
  graph.edges.forEach((e) => {
    const a = folderOfId.get(e.source);
    const b = folderOfId.get(e.target);
    if (a && b && a !== b) g.setEdge(a, b);
  });
  dagre.layout(g);
  const modules = groups.map((f) => {
    const p = g.node(f);
    const s = size(f);
    return {
      id: `module:${f}`,
      folder: f,
      expanded: expanded.has(f),
      files: byFolder.get(f),
      position: { x: p.x - s.w / 2, y: p.y - s.h / 2 },
      width: s.w,
      height: s.h,
      children: expanded.has(f)
        ? byFolder.get(f).map((n, i) => ({
            id: n.id,
            position: {
              x: MODULE_CHILD.pad + (i % 2) * (MODULE_CHILD.w + MODULE_CHILD.gap),
              y: MODULE_CHILD.head + Math.floor(i / 2) * (MODULE_CHILD.h + MODULE_CHILD.gap),
            },
          }))
        : [],
    };
  });
  const visible = (id) => {
    const f = folderOfId.get(id);
    return expanded.has(f) ? id : `module:${f}`;
  };
  const agg = new Map();
  graph.edges.forEach((e) => {
    const s = visible(e.source);
    const t = visible(e.target);
    if (s === t) return;
    const key = `${s}->${t}`;
    const cur = agg.get(key) ?? { id: key, source: s, target: t, count: 0, fileEdges: [] };
    cur.count++;
    cur.fileEdges.push(e.id);
    agg.set(key, cur);
  });
  return { modules, edges: [...agg.values()] };
}

/**
 * Build a hierarchical directory tree from graph nodes and real dependency counts.
 * Metric options: 'connections' (in + out), 'incoming', 'outgoing', 'files' (equal count 1).
 */
export function buildDirectoryTree(graph, { metric = 'connections', hidden = new Set() } = {}) {
  const visibleNodes = graph.nodes.filter((n) => !hidden.has(n.id));
  const root = { name: 'root', path: '', type: 'folder', children: [], files: [], fileCount: 0, value: 0, incoming: 0, outgoing: 0 };
  const folderMap = new Map([['', root]]);

  function ensureFolder(folderPath) {
    if (folderPath === '.' || !folderPath) return root;
    if (folderMap.has(folderPath)) return folderMap.get(folderPath);
    const parts = folderPath.split('/').filter(Boolean);
    let currentPath = '';
    let parent = root;
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      if (!folderMap.has(currentPath)) {
        const folderNode = {
          name: part,
          path: currentPath,
          type: 'folder',
          children: [],
          files: [],
          fileCount: 0,
          value: 0,
          incoming: 0,
          outgoing: 0,
        };
        folderMap.set(currentPath, folderNode);
        parent.children.push(folderNode);
      }
      parent = folderMap.get(currentPath);
    }
    return parent;
  }

  for (const node of visibleNodes) {
    const incoming = getIncoming(graph, node.id).length;
    const outgoing = getOutgoing(graph, node.id).length;
    const connections = incoming + outgoing;
    // Minimum visual area weight 1 so 0-connection files remain selectable in the treemap.
    const metricValue =
      metric === 'files'
        ? 1
        : metric === 'incoming'
          ? Math.max(1, incoming)
          : metric === 'outgoing'
            ? Math.max(1, outgoing)
            : Math.max(1, connections);

    const folder = ensureFolder(folderOf(node));
    folder.files.push({
      type: 'file',
      id: node.id,
      label: node.label,
      path: node.path,
      category: node.category,
      folder: folderOf(node),
      incoming,
      outgoing,
      connections,
      rawValue:
        metric === 'files'
          ? 1
          : metric === 'incoming'
            ? incoming
            : metric === 'outgoing'
              ? outgoing
              : connections,
      value: metricValue,
    });
  }

  function aggregate(dir) {
    dir.children.sort((a, b) => a.name.localeCompare(b.name));
    dir.files.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
    let fileCount = dir.files.length;
    let value = dir.files.reduce((sum, f) => sum + f.value, 0);
    let incoming = dir.files.reduce((sum, f) => sum + f.incoming, 0);
    let outgoing = dir.files.reduce((sum, f) => sum + f.outgoing, 0);
    for (const sub of dir.children) {
      aggregate(sub);
      fileCount += sub.fileCount;
      value += sub.value;
      incoming += sub.incoming;
      outgoing += sub.outgoing;
    }
    dir.fileCount = fileCount;
    dir.value = value;
    dir.incoming = incoming;
    dir.outgoing = outgoing;
  }

  aggregate(root);
  return { root, folderMap };
}

/** Deterministic slice-and-dice / squarified treemap rectangle subdivision. */
function squarifyItems(items, rect) {
  if (!items.length || rect.width <= 0 || rect.height <= 0) return [];
  const total = items.reduce((s, it) => s + Math.max(it.value, 0), 0);
  if (total <= 0) return [];

  const sorted = [...items].sort((a, b) => b.value - a.value);
  const results = [];

  function worstAspect(row, sideLen, scale) {
    if (!row.length || sideLen <= 0) return Infinity;
    const sum = row.reduce((s, r) => s + r.value * scale, 0);
    const maxA = Math.max(...row.map((r) => r.value * scale));
    const minA = Math.min(...row.map((r) => r.value * scale));
    const s2 = sum * sum;
    const w2 = sideLen * sideLen;
    return Math.max((w2 * maxA) / s2, s2 / (w2 * minA));
  }

  const area = rect.width * rect.height;
  const scale = area / total;
  let x = rect.x;
  let y = rect.y;
  let w = rect.width;
  let h = rect.height;
  let remaining = sorted;

  while (remaining.length > 0) {
    const shortSide = Math.min(w, h);
    const horizontalStrip = w >= h;
    const row = [remaining[0]];
    let idx = 1;
    while (idx < remaining.length) {
      const next = [...row, remaining[idx]];
      if (worstAspect(next, shortSide, scale) <= worstAspect(row, shortSide, scale)) {
        row.push(remaining[idx]);
        idx++;
      } else {
        break;
      }
    }
    remaining = remaining.slice(idx);

    const rowArea = row.reduce((s, r) => s + r.value * scale, 0);
    if (horizontalStrip) {
      const stripW = h > 0 ? rowArea / h : 0;
      let curY = y;
      for (const item of row) {
        const itemH = stripW > 0 ? (item.value * scale) / stripW : 0;
        results.push({ item, x, y: curY, width: stripW, height: itemH });
        curY += itemH;
      }
      x += stripW;
      w = Math.max(0, w - stripW);
    } else {
      const stripH = w > 0 ? rowArea / w : 0;
      let curX = x;
      for (const item of row) {
        const itemW = stripH > 0 ? (item.value * scale) / stripH : 0;
        results.push({ item, x: curX, y, width: itemW, height: stripH });
        curX += itemW;
      }
      y += stripH;
      h = Math.max(0, h - stripH);
    }
  }
  return results;
}

/**
 * Computes deterministic hierarchical treemap rectangles for folders and files inside `{width, height}`.
 */
export function treemapLayout(
  graph,
  { width = 900, height = 540, metric = 'connections', hidden = new Set(), focusFolder = '' } = {},
) {
  const { root, folderMap } = buildDirectoryTree(graph, { metric, hidden });
  const targetDir = (focusFolder && folderMap.get(focusFolder)) || root;

  const folders = [];
  const files = [];

  function layoutNode(dir, rect, depth) {
    const entries = [
      ...dir.children.filter((c) => c.fileCount > 0),
      ...dir.files,
    ];
    if (!entries.length) return;

    const placed = squarifyItems(entries, rect);
    for (const p of placed) {
      const pad = 3;
      const box = {
        x: p.x + pad,
        y: p.y + pad,
        width: Math.max(0, p.width - pad * 2),
        height: Math.max(0, p.height - pad * 2),
      };
      if (p.item.type === 'folder') {
        const headerH = box.height > 44 && box.width > 70 ? 22 : 0;
        folders.push({
          ...p.item,
          depth,
          ...box,
          headerH,
        });
        if (box.width > 16 && box.height > headerH + 12) {
          layoutNode(
            p.item,
            {
              x: box.x + 2,
              y: box.y + headerH + 2,
              width: Math.max(0, box.width - 4),
              height: Math.max(0, box.height - headerH - 4),
            },
            depth + 1,
          );
        }
      } else {
        files.push({
          ...p.item,
          depth,
          ...box,
        });
      }
    }
  }

  layoutNode(targetDir, { x: 4, y: 4, width: Math.max(100, width - 8), height: Math.max(100, height - 8) }, 0);

  const breadcrumbs = [];
  if (targetDir.path) {
    const parts = targetDir.path.split('/');
    let cur = '';
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part;
      breadcrumbs.push({ label: part, path: cur });
    }
  }

  return {
    folders,
    files,
    currentFolder: targetDir,
    breadcrumbs,
    totalFiles: targetDir.fileCount,
    totalValue: targetDir.value,
  };
}
