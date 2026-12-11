import { CircleAlert, ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import { Button } from '../ui/button';

export function CycleAnalysisPanel({
  graph,
  cycles,
  activeCycle,
  onInspectCycle,
  onClearCycle,
  onSelectFile,
}) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const affectedFiles = new Set(cycles.flatMap((c) => c.members)).size;

  return (
    <section className="cycle-section" aria-label="Circular dependency analysis" data-testid="cycle-analysis">
      <div className="section-title">
        <div className="flex flex-wrap items-center gap-3">
          <h2>Circular dependency analysis</h2>
          <span className="muted text-xs" data-testid="cycle-summary">
            {cycles.length} detected {cycles.length === 1 ? 'cycle' : 'cycles'} · {affectedFiles} affected{' '}
            {affectedFiles === 1 ? 'file' : 'files'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {activeCycle && (
            <Button type="button" size="sm" variant="ghost" onClick={onClearCycle}>
              <X size={13} />
              Clear cycle focus
            </Button>
          )}
          {cycles.length > 0 ? (
            <span className="status critical">
              <CircleAlert size={11} />
              Needs attention
            </span>
          ) : (
            <span className="status">
              <CheckCircle2 size={11} />
              No cycles detected
            </span>
          )}
        </div>
      </div>

      {cycles.length === 0 ? (
        <div className="cycle-empty">
          <CheckCircle2 size={16} className="text-success" />
          <span>
            No circular dependencies or strongly connected components were found in the current graph.
          </span>
        </div>
      ) : (
        <div className="cycle-list">
          {cycles.map((c) => {
            const isActive = activeCycle?.id === c.id;
            const chainLabels = [...c.nodes, c.nodes[0]]
              .map((id) => byId.get(id)?.label ?? id)
              .join(' → ');
            const kindLabel =
              c.kind === 'self-import'
                ? 'Self-import'
                : c.kind === 'simple-cycle'
                  ? 'Simple cycle'
                  : `Strongly connected component (${c.members.length} files)`;
            const severityClass =
              c.severity === 'high' ? 'critical' : c.severity === 'medium' ? 'warning' : '';

            return (
              <div
                className={`cycle-card ${isActive ? 'active' : ''}`}
                key={c.id}
                data-testid={`cycle-card-${c.id}`}
              >
                <div className="cycle-card-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <CircleAlert size={15} className="text-destructive" />
                    <span className={`status ${severityClass}`}>
                      {c.severity[0].toUpperCase() + c.severity.slice(1)} severity
                    </span>
                    <span className="cycle-kind-badge">{kindLabel}</span>
                    {c.modules?.length > 0 && (
                      <span className="muted text-[11px]">
                        {c.modules.length} {c.modules.length === 1 ? 'folder' : 'folders'}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant={isActive ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => (isActive ? onClearCycle() : onInspectCycle(c))}
                    data-testid={`focus-cycle-${c.id}`}
                  >
                    {isActive ? 'Focused' : 'Focus cycle'}
                    <ArrowUpRight size={13} />
                  </Button>
                </div>

                <div className="cycle-chain mono" data-testid={`cycle-chain-${c.id}`}>
                  {chainLabels}
                </div>

                {c.kind === 'strongly-connected-component' && (
                  <p className="muted text-[11px] mt-1">
                    Showing shortest representative cycle within this strongly connected component (
                    {c.members.length} mutually reachable files).
                  </p>
                )}

                <div className="cycle-members">
                  {c.members.map((memberId) => {
                    const node = byId.get(memberId);
                    if (!node) return null;
                    return (
                      <button
                        key={memberId}
                        type="button"
                        className="cycle-member-chip"
                        onClick={() => onSelectFile(memberId)}
                        title={`Inspect ${node.path}`}
                      >
                        <span className={`category-dot ${node.category}`} />
                        <span>{node.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
