import { useMemo } from 'react';
import { moduleLayout, MODULE_CHILD } from '../../services/graphLayouts';
import { FlowCanvas, nodeState, edgeStyle } from './FlowCanvas';

export function ModuleGraph({ graph, view, expanded, onToggle, onExpandAll, onCollapseAll }) {
  const layout = useMemo(
    () => moduleLayout(graph, expanded),
    [graph, expanded, view.layoutVersion],
  );

  const folderStats = useMemo(
    () =>
      Object.fromEntries(
        layout.modules.map((m) => {
          const ids = new Set(m.files.map((f) => f.id));
          let inner = 0;
          let external = 0;
          graph.edges.forEach((e) => {
            const a = ids.has(e.source);
            const b = ids.has(e.target);
            if (a && b) inner++;
            else if (a || b) external++;
          });
          return [m.folder, { inner, external }];
        }),
      ),
    [layout, graph],
  );

  const { nodes, hiddenNodeIds } = useMemo(() => {
    const hiddenIds = new Set();
    const allNodes = layout.modules.flatMap((m) => {
      const ids = m.files.map((f) => f.id);
      const any = (k) => ids.some((id) => nodeState(id, view)[k]);
      const dim = view.emphasis.nodes ? !ids.some((id) => view.emphasis.nodes.has(id)) : false;
      const groupHidden = ids.every((id) => view.hidden.has(id));
      if (groupHidden) hiddenIds.add(m.id);

      const group = {
        id: m.id,
        type: 'module',
        position: view.overrides[m.id] ?? m.position,
        width: m.width,
        height: m.height,
        hidden: groupHidden,
        data: {
          folder: m.folder,
          expanded: m.expanded,
          count: m.files.length,
          onToggle,
          dim,
          hasSelected: ids.includes(view.selected),
          cycle: any('cycle'),
          ...folderStats[m.folder],
        },
      };

      const kids = m.children.map((c) => {
        const f = m.files.find((x) => x.id === c.id);
        const isHidden = view.hidden.has(c.id);
        if (isHidden) hiddenIds.add(c.id);
        return {
          id: c.id,
          type: 'file',
          parentId: m.id,
          extent: 'parent',
          position: view.overrides[c.id] ?? c.position,
          width: MODULE_CHILD.w,
          height: MODULE_CHILD.h,
          hidden: isHidden,
          selected: c.id === view.selected,
          data: {
            label: f.label,
            path: f.path,
            category: f.category,
            compact: true,
            outgoing: graph.edges.filter((e) => e.source === f.id).length,
            ...nodeState(c.id, view),
          },
        };
      });

      return [group, ...kids];
    });
    return { nodes: allNodes, hiddenNodeIds: hiddenIds };
  }, [
    layout,
    folderStats,
    view.overrides,
    view.hidden,
    view.selected,
    view.emphasis,
    onToggle,
    graph,
  ]);

  const edges = useMemo(
    () =>
      layout.edges
        .filter((e) => !hiddenNodeIds.has(e.source) && !hiddenNodeIds.has(e.target))
        .map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          label: e.count > 1 ? String(e.count) : undefined,
          labelStyle: { fontSize: 9 },
          ...edgeStyle(e.id, view, { fileEdges: e.fileEdges }),
        })),
    [layout, hiddenNodeIds, view.emphasis],
  );

  return (
    <FlowCanvas
      nodes={nodes}
      edges={edges}
      view={view}
      onMove={view.onMove}
      fitKey={`module-${[...expanded].join('|')}-${view.layoutVersion}-${view.fitNonce}`}
      label="Module view"
    >
      <div className="canvas-overlay">
        <span className="muted text-[11px] font-medium">
          {expanded.size}/{layout.modules.length} groups expanded
        </span>
        {onExpandAll && (
          <button
            type="button"
            className="overlay-action-btn"
            onClick={() => onExpandAll(layout.modules.map((m) => m.folder))}
          >
            Expand all
          </button>
        )}
        {onCollapseAll && (
          <button type="button" className="overlay-action-btn" onClick={onCollapseAll}>
            Collapse all
          </button>
        )}
      </div>
    </FlowCanvas>
  );
}
