import { useMemo } from 'react';
import { forceLayout, networkSize } from '../../services/graphLayouts';
import { degreeMap } from '../../services/graphModel';
import { FlowCanvas, nodeState, edgeStyle } from './FlowCanvas';

export function NetworkGraph({ graph, view }) {
  const base = useMemo(() => forceLayout(graph), [graph, view.layoutVersion]);
  const deg = useMemo(() => degreeMap(graph), [graph]);

  const nodes = useMemo(
    () =>
      graph.nodes.map((n) => {
        const size = networkSize(deg.get(n.id) ?? 0);
        return {
          id: n.id,
          type: 'dot',
          position: view.overrides[n.id] ?? base[n.id] ?? { x: 0, y: 0 },
          width: size,
          height: size,
          hidden: view.hidden.has(n.id),
          selected: n.id === view.selected,
          data: {
            label: n.label,
            path: n.path,
            category: n.category,
            size,
            ...nodeState(n.id, view),
          },
        };
      }),
    [graph, base, deg, view.overrides, view.hidden, view.selected, view.emphasis],
  );

  const edges = useMemo(
    () =>
      graph.edges
        .filter((e) => !view.hidden.has(e.source) && !view.hidden.has(e.target))
        .map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'straight',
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
      fitKey={`net-${view.layoutVersion}-${view.fitNonce}`}
      label="Network view"
    />
  );
}
