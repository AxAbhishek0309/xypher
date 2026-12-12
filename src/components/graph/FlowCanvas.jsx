import { memo, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  useReactFlow,
} from '@xyflow/react';
import {
  FileCode2,
  Box,
  Braces,
  Settings2,
  Layers,
  GitBranch,
  ChevronDown,
  ChevronRight,
  Folder,
  Crosshair,
  X,
} from 'lucide-react';

export const categoryIcons = {
  entry: FileCode2,
  component: Box,
  page: Layers,
  service: Braces,
  utility: GitBranch,
  configuration: Settings2,
};

const FileNode = memo(function FileNode({ data }) {
  const Icon = categoryIcons[data.category] || FileCode2;
  const relBadge = data.selected
    ? 'SEL'
    : data.incoming && data.outgoingNeighbor
      ? 'BOTH'
      : data.incoming
        ? 'IN'
        : data.outgoingNeighbor
          ? 'OUT'
          : null;

  return (
    <div
      className={`file-node ${data.category} ${data.selected ? 'selected' : ''} ${data.incoming ? 'incoming-neighbor' : ''} ${data.outgoingNeighbor ? 'outgoing-neighbor' : ''} ${data.dim ? 'dim' : ''} ${data.cycle ? 'cycle' : ''} ${data.searchMatch ? 'search-match' : ''} ${data.compact ? 'compact' : ''}`}
      data-testid={`node-${data.label}`}
      title={`${data.path || data.label} (${data.category})`}
    >
      <Handle type="target" position={data.vertical ? Position.Top : Position.Left} />
      <div className="node-title">
        <Icon />
        <span className="node-label-text">{data.label}</span>
        {relBadge ? (
          <span
            className={`node-rel-badge ${data.selected ? 'sel' : data.incoming && data.outgoingNeighbor ? 'both' : data.incoming ? 'in' : 'out'}`}
          >
            {relBadge}
          </span>
        ) : (
          <span className="node-count" title="Outgoing imports">
            {data.outgoing}
          </span>
        )}
      </div>
      {!data.compact && (
        <div className="node-folder-row">
          <span className="node-folder">{data.folder}</span>
          {data.cycle && <span className="node-cycle-dot" title="In circular dependency" />}
        </div>
      )}
      <Handle type="source" position={data.vertical ? Position.Bottom : Position.Right} />
    </div>
  );
});

const DotNode = memo(function DotNode({ data }) {
  return (
    <div
      className={`dot-node ${data.category} ${data.selected ? 'selected' : ''} ${data.incoming ? 'incoming-neighbor' : ''} ${data.outgoingNeighbor ? 'outgoing-neighbor' : ''} ${data.dim ? 'dim' : ''} ${data.cycle ? 'cycle' : ''} ${data.searchMatch ? 'search-match' : ''}`}
      style={{ width: data.size, height: data.size }}
      data-testid={`node-${data.label}`}
      title={`${data.path || data.label} · ${data.category}`}
    >
      <Handle type="target" position={Position.Top} className="center-handle" />
      <Handle type="source" position={Position.Bottom} className="center-handle" />
      <span className="dot-label">{data.label}</span>
    </div>
  );
});

const ModuleNode = memo(function ModuleNode({ data }) {
  return (
    <div
      className={`module-node ${data.expanded ? 'expanded' : ''} ${data.hasSelected ? 'has-selected' : ''} ${data.dim ? 'dim' : ''} ${data.cycle ? 'cycle' : ''}`}
      data-testid={`module-${data.folder}`}
    >
      <Handle type="target" position={Position.Left} />
      <button
        type="button"
        className="module-head nodrag"
        onClick={(e) => {
          e.stopPropagation();
          data.onToggle(data.folder);
        }}
        aria-label={`${data.expanded ? 'Collapse' : 'Expand'} ${data.folder}`}
      >
        {data.expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <Folder size={13} />
        <span className="truncate">{data.folder}</span>
        <span className="node-count">{data.count} files</span>
      </button>
      {!data.expanded && (
        <div className="node-folder">
          {data.inner} internal · {data.external} cross-module imports
        </div>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
});

const nodeTypes = { file: FileNode, dot: DotNode, module: ModuleNode };

/** Visual state for one file, derived from the shared emphasis — never affects position. */
export function nodeState(id, view) {
  return {
    selected: id === view.selected,
    incoming: view.emphasis.incomingNodes?.has(id) ?? false,
    outgoingNeighbor: view.emphasis.outgoingNodes?.has(id) ?? false,
    dim: view.emphasis.nodes ? !view.emphasis.nodes.has(id) : false,
    cycle: view.emphasis.cycleNodes.has(id),
    searchMatch: view.emphasis.searchMatches ? view.emphasis.searchMatches.has(id) : false,
  };
}

export function edgeStyle(id, view, { fileEdges } = {}) {
  const ids = fileEdges ?? [id];
  const cycle = ids.some((i) => view.emphasis.cycleEdges.has(i));
  const inc = ids.some((i) => view.emphasis.incoming.has(i));
  const outg = ids.some((i) => view.emphasis.outgoing.has(i));
  const color = cycle
    ? 'var(--destructive)'
    : inc
      ? 'var(--service)'
      : outg
        ? 'var(--success)'
        : 'var(--muted-foreground)';
  const strong = cycle || inc || outg;
  return {
    animated: cycle,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: strong ? 15 : 12,
      height: strong ? 15 : 12,
      color,
    },
    style: {
      stroke: color,
      strokeWidth: strong ? 2.5 : 1.15,
      opacity: strong ? 1 : view.emphasis.nodes ? 0.08 : 0.55,
    },
    zIndex: strong ? 2 : 0,
  };
}

export function FlowCanvas({ nodes, edges, view, onMove, fitKey, label, children = null }) {
  const { fitView } = useReactFlow();

  // Fit only when the layout itself changes (mode, data, reset) — never on selection.
  useEffect(() => {
    const t = setTimeout(() => fitView({ padding: 0.14, duration: 220 }), 60);
    return () => clearTimeout(t);
  }, [fitKey, fitView]);

  // Explicit locate-node zoom (only triggered when user clicks Locate / Zoom-to-file)
  useEffect(() => {
    if (!view.locateRequest?.id) return;
    const t = setTimeout(() => {
      fitView({
        nodes: [{ id: view.locateRequest.id }],
        padding: 2.2,
        maxZoom: 1.15,
        duration: 320,
      });
    }, 30);
    return () => clearTimeout(t);
  }, [view.locateRequest, fitView]);

  const onNodesChange = useCallback(
    (changes) => {
      const list = Array.isArray(changes)
        ? changes
        : changes && typeof changes[Symbol.iterator] === 'function'
          ? Array.from(changes)
          : [];
      list.forEach((c) => {
        if (c?.type === 'position' && c.position) onMove(c.id, c.position);
      });
    },
    [onMove],
  );

  const onNodeClick = useCallback(
    (_, n) => {
      if (n.type !== 'module') view.onSelect(n.id);
    },
    [view.onSelect],
  );

  const onNodeDoubleClick = useCallback(
    (_, n) => {
      if (n.type !== 'module') {
        view.onSelect(n.id);
        view.onLocate?.(n.id);
      }
    },
    [view.onSelect, view.onLocate],
  );

  const selectedNode = view.selected ? nodes.find((n) => n.id === view.selected) : null;

  return (
    <div className="graph-stage" aria-label={label}>
      {children}
      {selectedNode && view.showSelectionHud !== false && (
        <div className="canvas-selection-hud" role="status">
          <span className="hud-dot" />
          <span className="mono font-medium truncate max-w-[160px]">
            {selectedNode.data?.label || selectedNode.id}
          </span>
          <span className="hud-stat in">
            {view.emphasis.incoming?.size ?? 0} in
          </span>
          <span className="hud-stat out">
            {view.emphasis.outgoing?.size ?? 0} out
          </span>
          {view.onLocate && (
            <button
              type="button"
              className="hud-btn"
              onClick={() => view.onLocate(selectedNode.id)}
              title="Center and zoom on selected file (or double-click node)"
            >
              <Crosshair size={11} />
              Locate
            </button>
          )}
          <button
            type="button"
            className="hud-btn-icon"
            onClick={view.onClear}
            aria-label="Clear selected node"
            title="Clear selection"
          >
            <X size={12} />
          </button>
        </div>
      )}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onPaneClick={view.onClear}
        nodesConnectable={false}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={22} size={1.2} color="var(--graph-dot)" />
        <Controls showInteractive={false} />
        {view.minimap && (
          <MiniMap
            pannable
            zoomable
            nodeColor={(n) =>
              n.id === view.selected
                ? '#B7F36B'
                : view.emphasis.cycleNodes?.has(n.id)
                  ? '#e11d48'
                  : '#94a3b8'
            }
          />
        )}
      </ReactFlow>
    </div>
  );
}
