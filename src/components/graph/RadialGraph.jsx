import { useMemo } from 'react';
import { radialLayout, NODE_W, NODE_H } from '../../services/graphLayouts';
import { folderOf } from '../../services/graphModel';
import { FlowCanvas, nodeState, edgeStyle } from './FlowCanvas';

export function RadialGraph({ graph, view, root, onRootChange }) {
  const { positions, levels } = useMemo(
    () => radialLayout(graph, root),
    [graph, root, view.layoutVersion],
  );

  const nodes = useMemo(
    () =>
      graph.nodes.map((n) => ({
        id: n.id,
        type: 'file',
        position: view.overrides[n.id] ?? positions[n.id] ?? { x: 0, y: 0 },
        width: NODE_W,
        height: NODE_H,
        hidden: view.hidden.has(n.id),
        selected: n.id === view.selected,
        data: {
          label: n.label,
          path: n.path,
          category: n.category,
          folder: `hop ${levels[n.id] ?? 0} · ${folderOf(n)}`,
          outgoing: graph.edges.filter((e) => e.source === n.id).length,
          ...nodeState(n.id, view),
        },
      })),
    [graph, positions, levels, view.overrides, view.hidden, view.selected, view.emphasis],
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
      fitKey={`radial-${root}-${view.layoutVersion}-${view.fitNonce}`}
      label="Radial view"
    >
      <div className="canvas-overlay">
        <label htmlFor="radial-root">Root file</label>
        <select
          id="radial-root"
          value={root}
          onChange={(e) => onRootChange(e.target.value)}
        >
          {graph.nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.label}
            </option>
          ))}
        </select>
        <span className="overlay-hint">Arrows show import direction</span>
      </div>
    </FlowCanvas>
  );
}
