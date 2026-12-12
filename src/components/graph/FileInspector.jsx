import {
  FileCode2,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  CircleAlert,
  ChevronRight,
  CheckCircle2,
  Orbit,
  Crosshair,
} from 'lucide-react';
import { Button } from '../ui/button';
import { getIncoming, getOutgoing } from '../../services/graphModel';

export function FileInspector({
  graph,
  selectedId,
  cycles,
  direction,
  onDirectionChange,
  focused,
  onToggleFocus,
  onSelectFile,
  onInspectCycle,
  onSetRadialRoot,
  onLocateFile = undefined,
  onClearSelection,
  onClose,
  isOpen,
}) {
  if (!isOpen) return null;

  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const file = selectedId ? byId.get(selectedId) : null;

  const incomingIds = file ? getIncoming(graph, file.id) : [];
  const outgoingIds = file ? getOutgoing(graph, file.id) : [];
  const incomingNodes = incomingIds.map((id) => byId.get(id)).filter(Boolean);
  const outgoingNodes = outgoingIds.map((id) => byId.get(id)).filter(Boolean);
  const relatedCycles = file ? cycles.filter((c) => c.members.includes(file.id)) : [];

  return (
    <aside className="inspector" aria-label="File inspector" data-testid="file-inspector">
      <div className="inspector-head">
        <span>FILE INSPECTOR</span>
        <div className="flex items-center gap-1">
          {file && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11px]"
              onClick={onClearSelection}
              aria-label="Clear file selection"
              data-testid="inspector-clear"
            >
              Clear
            </Button>
          )}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={onClose}
            aria-label="Close file inspector"
            data-testid="inspector-close"
          >
            <X size={14} />
          </Button>
        </div>
      </div>

      {file ? (
        <div className="inspector-body">
          <div className="flex items-center justify-between gap-2">
            <span className={`category-badge ${file.category}`}>{file.category}</span>
            {relatedCycles.length > 0 ? (
              <span className="status critical" data-testid="inspector-cycle-status">
                In circular dependency
              </span>
            ) : (
              <span className="status" data-testid="inspector-cycle-status">
                <CheckCircle2 size={11} />
                Acyclic
              </span>
            )}
          </div>

          <h2 data-testid="inspector-file-name">{file.label}</h2>
          <p className="inspector-path" data-testid="inspector-file-path">
            {file.path}
          </p>

          <div className="inspector-metrics">
            <div data-testid="inspector-incoming-count">
              <strong>{incomingNodes.length}</strong>
              <span>Incoming imports</span>
            </div>
            <div data-testid="inspector-outgoing-count">
              <strong>{outgoingNodes.length}</strong>
              <span>Outgoing imports</span>
            </div>
          </div>

          <div className="inspector-controls">
            <select
              aria-label="Dependency direction"
              value={direction}
              onChange={(e) => onDirectionChange(e.target.value)}
              className="w-full"
            >
              <option value="all">All connections</option>
              <option value="incoming">Incoming only</option>
              <option value="outgoing">Outgoing only</option>
            </select>

            <div className="inspector-action-row">
              <Button
                type="button"
                size="sm"
                variant={focused ? 'default' : 'outline'}
                className="flex-1"
                onClick={onToggleFocus}
              >
                <Crosshair size={13} />
                {focused ? 'Show full graph' : 'Focus node'}
              </Button>
              {onSetRadialRoot && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onSetRadialRoot(file.id)}
                  title="Center Radial View on this file"
                >
                  <Orbit size={13} />
                  Radial
                </Button>
              )}
              {onLocateFile && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onLocateFile(file.id)}
                  title="Zoom and center graph on this file"
                >
                  Locate
                </Button>
              )}
            </div>
          </div>

          <h3>
            <ArrowDownLeft size={12} className="inline mr-1" style={{ color: 'var(--service)' }} />
            Imported by · {incomingNodes.length}
          </h3>
          {incomingNodes.length > 0 ? (
            <div className="dependency-list" data-testid="inspector-incoming-list">
              {incomingNodes.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  className="dependency-link-btn"
                  onClick={() => onSelectFile(n.id)}
                >
                  <span className="truncate">{n.label}</span>
                  <span className="dependency-link-meta">{n.path}</span>
                  <ChevronRight size={12} />
                </button>
              ))}
            </div>
          ) : (
            <p className="muted text-xs">No incoming imports</p>
          )}

          <h3>
            <ArrowUpRight size={12} className="inline mr-1 text-success" />
            Imports · {outgoingNodes.length}
          </h3>
          {outgoingNodes.length > 0 ? (
            <div className="dependency-list" data-testid="inspector-outgoing-list">
              {outgoingNodes.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  className="dependency-link-btn"
                  onClick={() => onSelectFile(n.id)}
                >
                  <span className="truncate">{n.label}</span>
                  <span className="dependency-link-meta">{n.path}</span>
                  <ChevronRight size={12} />
                </button>
              ))}
            </div>
          ) : (
            <p className="muted text-xs">No outgoing imports</p>
          )}

          {relatedCycles.length > 0 && (
            <div className="inspector-cycle-box" data-testid="inspector-cycle-chains">
              <div className="inspector-cycle-title">
                <CircleAlert size={13} />
                <span>
                  Circular dependency {relatedCycles.length > 1 ? 'chains' : 'chain'}
                </span>
              </div>
              {relatedCycles.map((cycle) => {
                const chain = [...cycle.nodes, cycle.nodes[0]];
                return (
                  <div key={cycle.id} className="inspector-cycle-item">
                    <div className="inspector-cycle-kind">
                      {cycle.kind === 'self-import'
                        ? 'Self-import'
                        : cycle.kind === 'simple-cycle'
                          ? 'Simple cycle'
                          : `Strongly connected component (${cycle.members.length} files)`}
                    </div>
                    <p className="mono text-[10px] leading-5">
                      {chain.map((id) => byId.get(id)?.label ?? id).join(' → ')}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full mt-2 h-7 text-[11px]"
                      onClick={() => onInspectCycle(cycle)}
                    >
                      Highlight cycle
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="empty-state border-0 px-0">
          <FileCode2 size={28} className="mx-auto" />
          <h2>Select a file</h2>
          <p>
            Click any file in the graph, matrix, or treemap to inspect its imports, dependents, and
            cycle status.
          </p>
        </div>
      )}
    </aside>
  );
}
