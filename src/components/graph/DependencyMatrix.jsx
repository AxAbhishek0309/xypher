import { useMemo, useState } from 'react';
import { ArrowRight, CircleAlert, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { degreeMap, folderOf } from '../../services/graphModel';

export function DependencyMatrix({ graph, view }) {
  const [sortBy, setSortBy] = useState('path');
  const [hovered, setHovered] = useState(null);
  const [selectedLink, setSelectedLink] = useState(null);

  const degrees = useMemo(() => degreeMap(graph), [graph]);

  const orderedNodes = useMemo(() => {
    const visible = graph.nodes.filter((n) => !view.hidden.has(n.id));
    return [...visible].sort((a, b) => {
      if (sortBy === 'degree') {
        return (degrees.get(b.id) ?? 0) - (degrees.get(a.id) ?? 0) || a.label.localeCompare(b.label);
      }
      if (sortBy === 'name') {
        return a.label.localeCompare(b.label);
      }
      return a.path.localeCompare(b.path);
    });
  }, [graph.nodes, view.hidden, sortBy, degrees]);

  const edgeLookup = useMemo(() => {
    const map = new Map();
    graph.edges.forEach((e) => {
      map.set(`${e.source}\0${e.target}`, e);
    });
    return map;
  }, [graph.edges]);

  const visibleEdgeCount = useMemo(() => {
    const ids = new Set(orderedNodes.map((n) => n.id));
    return graph.edges.filter((e) => ids.has(e.source) && ids.has(e.target)).length;
  }, [orderedNodes, graph.edges]);

  const hoveredSource = hovered ? orderedNodes.find((n) => n.id === hovered.source) : null;
  const hoveredTarget = hovered ? orderedNodes.find((n) => n.id === hovered.target) : null;
  const hoveredEdge = hovered ? edgeLookup.get(`${hovered.source}\0${hovered.target}`) : null;

  const isHighlightedNode = (id) =>
    !view.emphasis.nodes || view.emphasis.nodes.has(id);

  return (
    <div className="graph-stage matrix-stage" aria-label="Dependency matrix">
      <div className="subview-bar">
        <div className="subview-bar-left">
          <span className="subview-title">
            Rows import Columns · {orderedNodes.length} files · {visibleEdgeCount} links
          </span>
          {selectedLink && (
            <div className="matrix-selection-pill" data-testid="matrix-selected-link">
              <span className="mono">{selectedLink.sourceLabel}</span>
              <ArrowRight size={12} />
              <span className="mono">{selectedLink.targetLabel}</span>
              {selectedLink.isCycle && <span className="matrix-cycle-tag">Cycle</span>}
              <button
                type="button"
                className="matrix-jump-btn"
                onClick={() => view.onSelect(selectedLink.target)}
                title={`Inspect ${selectedLink.targetLabel}`}
              >
                Inspect target
              </button>
              <button
                type="button"
                className="matrix-clear-btn"
                aria-label="Clear relationship highlight"
                onClick={() => setSelectedLink(null)}
              >
                <X size={12} />
              </button>
            </div>
          )}
          {!selectedLink && hoveredSource && hoveredTarget && (
            <span className="matrix-hover-status">
              <span className="mono">{hoveredSource.label}</span>
              <ArrowRight size={11} />
              <span className="mono">{hoveredTarget.label}</span>
              <span className="muted">
                {hoveredEdge
                  ? view.emphasis.cycleEdges.has(hoveredEdge.id)
                    ? '· Circular import'
                    : '· Direct import'
                  : hoveredSource.id === hoveredTarget.id
                    ? '· Self'
                    : '· No direct import'}
              </span>
            </span>
          )}
        </div>
        <div className="subview-bar-right">
          <label htmlFor="matrix-sort" className="muted text-[11px]">
            Order
          </label>
          <select
            id="matrix-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="compact-select"
          >
            <option value="path">Folder & path</option>
            <option value="degree">Most connected</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      {orderedNodes.length === 0 ? (
        <div className="empty-state border-0 m-auto">
          <h2>No files match current filters</h2>
          <p>Adjust your search or category filter to view matrix relationships.</p>
        </div>
      ) : (
        <div className="matrix-scroll" role="region" aria-label="Dependency adjacency matrix">
          <table className="matrix-table">
            <thead>
              <tr>
                <th className="matrix-corner" scope="col">
                  <span>Importer ↓ / Imported →</span>
                </th>
                {orderedNodes.map((col) => {
                  const isSel = view.selected === col.id;
                  const isCycle = view.emphasis.cycleNodes.has(col.id);
                  const isMatch = view.emphasis.searchMatches?.has(col.id);
                  const dim = !isHighlightedNode(col.id);
                  const isHoveredCol = hovered?.target === col.id;
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      className={`matrix-col-header ${isSel ? 'selected' : ''} ${isCycle ? 'cycle' : ''} ${isMatch ? 'search-match' : ''} ${dim ? 'dim' : ''} ${isHoveredCol ? 'hovered' : ''}`}
                      title={`${col.path} (${col.category})`}
                    >
                      <button
                        type="button"
                        onClick={() => view.onSelect(col.id)}
                        className="matrix-header-btn"
                      >
                        <span className="matrix-col-label">{col.label}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {orderedNodes.map((row) => {
                const isSelRow = view.selected === row.id;
                const isCycleRow = view.emphasis.cycleNodes.has(row.id);
                const isMatchRow = view.emphasis.searchMatches?.has(row.id);
                const dimRow = !isHighlightedNode(row.id);
                const isHoveredRow = hovered?.source === row.id;

                return (
                  <tr key={row.id} className={isSelRow ? 'selected-row' : ''}>
                    <th
                      scope="row"
                      className={`matrix-row-header ${isSelRow ? 'selected' : ''} ${isCycleRow ? 'cycle' : ''} ${isMatchRow ? 'search-match' : ''} ${dimRow ? 'dim' : ''} ${isHoveredRow ? 'hovered' : ''}`}
                      title={`${row.path} (${row.category})`}
                    >
                      <button
                        type="button"
                        onClick={() => view.onSelect(row.id)}
                        className="matrix-row-btn"
                      >
                        <span className={`category-dot ${row.category}`} />
                        <span className="truncate">{row.label}</span>
                        <span className="matrix-row-folder">{folderOf(row)}</span>
                      </button>
                    </th>
                    {orderedNodes.map((col) => {
                      const edge = edgeLookup.get(`${row.id}\0${col.id}`);
                      const isSelf = row.id === col.id;
                      const isCycleEdge = edge && view.emphasis.cycleEdges.has(edge.id);
                      const isOutgoingSel = edge && view.selected === row.id;
                      const isIncomingSel = edge && view.selected === col.id;
                      const isAxisFocus =
                        view.selected === row.id ||
                        view.selected === col.id ||
                        hovered?.source === row.id ||
                        hovered?.target === col.id;
                      const isSelectedLink =
                        selectedLink &&
                        selectedLink.source === row.id &&
                        selectedLink.target === col.id;
                      const dimCell =
                        view.emphasis.nodes &&
                        !isOutgoingSel &&
                        !isIncomingSel &&
                        !isCycleEdge &&
                        !(
                          view.emphasis.nodes.has(row.id) && view.emphasis.nodes.has(col.id)
                        );

                      let cellClass = 'matrix-cell';
                      if (isSelf && !edge) cellClass += ' self';
                      if (edge) cellClass += ' active';
                      if (isCycleEdge) cellClass += ' cycle';
                      else if (isOutgoingSel) cellClass += ' outgoing';
                      else if (isIncomingSel) cellClass += ' incoming';
                      if (isAxisFocus) cellClass += ' axis-highlight';
                      if (isSelectedLink) cellClass += ' cell-selected';
                      if (dimCell) cellClass += ' dim';

                      return (
                        <td
                          key={col.id}
                          className={cellClass}
                          onMouseEnter={() => setHovered({ source: row.id, target: col.id })}
                          onMouseLeave={() => setHovered(null)}
                        >
                          {edge ? (
                            <button
                              type="button"
                              className="matrix-cell-btn"
                              data-testid={`matrix-cell-${row.id}-${col.id}`}
                              aria-label={`${row.label} imports ${col.label}${isCycleEdge ? ' (circular dependency)' : ''}`}
                              title={`${row.label} → ${col.label}${isCycleEdge ? ' (circular)' : ''}`}
                              onClick={() => {
                                setSelectedLink({
                                  source: row.id,
                                  target: col.id,
                                  sourceLabel: row.label,
                                  targetLabel: col.label,
                                  isCycle: !!isCycleEdge,
                                });
                                view.onSelect(row.id);
                              }}
                            >
                              <span className="matrix-mark" />
                            </button>
                          ) : (
                            <span
                              className="matrix-empty-cell"
                              aria-hidden="true"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="subview-legend">
        <span>
          <i className="legend-swatch import" />
          Direct import
        </span>
        <span>
          <ArrowUpRight size={12} className="text-success" />
          Outgoing from selected
        </span>
        <span>
          <ArrowDownLeft size={12} style={{ color: 'var(--service)' }} />
          Incoming to selected
        </span>
        <span>
          <CircleAlert size={12} className="text-destructive" />
          Circular dependency
        </span>
        <span>
          <i className="legend-swatch self" />
          Diagonal (same file)
        </span>
      </div>
    </div>
  );
}
