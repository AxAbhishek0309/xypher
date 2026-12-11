import { useMemo } from 'react';
import { hierarchicalLayout, NODE_W, NODE_H } from '../../services/graphLayouts';
import { folderOf } from '../../services/graphModel';
import { FlowCanvas, nodeState, edgeStyle } from './FlowCanvas';

export function ArchitectureGraph({ graph, view, layoutDirection = 'LR' }) {
  const base = useMemo(
    () => hierarchicalLayout(graph, layoutDirection),
    [graph, layoutDirection, view.layoutVersion],
  );
  const out = useMemo(() => {
    const m = new Map();
    graph.edges.forEach((e) => m.set(e.source, (m.get(e.source) ?? 0) + 1));
    return m;
  }, [graph]);

  const nodes = useMemo(
    () =>
      graph.nodes.map((n) => ({
        id: n.id,
        type: 'file',
        position: view.overrides[n.id] ?? base[n.id] ?? { x: 0, y: 0 },
        width: NODE_W,
        height: NODE_H,
        hidden: view.hidden.has(n.id),
        selected: n.id === view.selected,
        data: {
          label: n.label,
          path: n.path,
          category: n.category,
          folder: folderOf(n),
          outgoing: out.get(n.id) ?? 0,
          vertical: layoutDirection === 'TB',
          ...nodeState(n.id, view),
        },
      })),
    [
      graph,
      base,
      out,
      view.overrides,
      view.hidden,
      view.selected,
      view.emphasis,
      layoutDirection,
    ],
  );

  const edges = useMemo(
    () =>
      graph.edges
        .filter((e) => !view.hidden.has(e.source) && !view.hidden.has(e.target))
        .map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          ...edgeStyle(e.id, view),
        })),
    [graph, view.hidden, view.emphasis],
  );

  return (
    <FlowCanvas
      nodes={nodes}
      edges={edges}
      view={view}
      onMove={view.onMove}
      fitKey={`arch-${layoutDirection}-${view.layoutVersion}-${view.fitNonce}`}
      label="Architecture map"
    />
  );
}
