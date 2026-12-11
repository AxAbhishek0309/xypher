import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Folder, ArrowUp, CircleAlert, Home } from 'lucide-react';
import { treemapLayout } from '../../services/graphLayouts';

const METRIC_LABELS = {
  connections: 'Area: Total connections (in + out)',
  incoming: 'Area: Incoming imports (dependents)',
  outgoing: 'Area: Outgoing imports (dependencies)',
  files: 'Area: Equal file count (1 per file)',
};

export function CodebaseTreemap({ graph, view, resetNonce = 0 }) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ width: 900, height: 520 });
  const [metric, setMetric] = useState('connections');
  const [focusFolder, setFocusFolder] = useState('');
  const [hoveredItem, setHoveredItem] = useState(null);

  useEffect(() => {
    setFocusFolder('');
  }, [resetNonce, graph]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(
    () =>
      treemapLayout(graph, {
        width: size.width,
        height: size.height,
        metric,
        hidden: view.hidden,
        focusFolder,
      }),
    [graph, size.width, size.height, metric, view.hidden, focusFolder],
  );

  const parentFolder = useMemo(() => {
    if (!focusFolder) return null;
    const idx = focusFolder.lastIndexOf('/');
    return idx === -1 ? '' : focusFolder.slice(0, idx);
  }, [focusFolder]);

  return (
    <div className="graph-stage treemap-stage" aria-label="Codebase treemap">
      <div className="subview-bar">
        <div className="subview-bar-left">
          <nav className="treemap-breadcrumbs" aria-label="Treemap folder path">
            <button
              type="button"
              className={`treemap-crumb ${focusFolder === '' ? 'active' : ''}`}
              onClick={() => setFocusFolder('')}
            >
              <Home size={12} />
              <span>All files</span>
            </button>
            {layout.breadcrumbs.map((crumb) => (
              <span key={crumb.path} className="treemap-crumb-group">
                <ChevronRight size={12} className="muted" />
                <button
                  type="button"
                  className={`treemap-crumb ${focusFolder === crumb.path ? 'active' : ''}`}
                  onClick={() => setFocusFolder(crumb.path)}
                >
                  {crumb.label}
                </button>
              </span>
            ))}
          </nav>
          {parentFolder !== null && (
            <button
              type="button"
              className="overlay-action-btn"
              onClick={() => setFocusFolder(parentFolder)}
            >
              <ArrowUp size={12} />
              Parent level
            </button>
          )}
        </div>

        <div className="subview-bar-right">
          <span className="muted text-[11px] hidden md:inline">{METRIC_LABELS[metric]}</span>
          <label htmlFor="treemap-metric" className="muted text-[11px]">
            Tile area
          </label>
          <select
            id="treemap-metric"
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            className="compact-select"
          >
            <option value="connections">Total connections</option>
            <option value="incoming">Incoming imports</option>
            <option value="outgoing">Outgoing imports</option>
            <option value="files">File count</option>
          </select>
        </div>
      </div>

      <div className="treemap-canvas-wrap" ref={containerRef}>
        {layout.totalFiles === 0 ? (
          <div className="empty-state border-0 m-auto">
            <h2>No files to visualize</h2>
            <p>Adjust your filters or select another directory level.</p>
          </div>
        ) : (
          <div
            className="treemap-canvas"
            style={{ width: size.width, height: size.height }}
            onMouseLeave={() => setHoveredItem(null)}
          >
            {layout.folders.map((folder) => {
              const isDim =
                view.emphasis.nodes &&
                !layout.files.some(
                  (f) =>
                    (f.folder === folder.path || f.folder.startsWith(`${folder.path}/`)) &&
                    view.emphasis.nodes.has(f.id),
                );
              return (
                <div
                  key={folder.path}
                  className={`treemap-folder depth-${Math.min(folder.depth, 3)} ${isDim ? 'dim' : ''}`}
                  style={{
                    left: folder.x,
                    top: folder.y,
                    width: folder.width,
                    height: folder.height,
                  }}
                  data-testid={`treemap-folder-${folder.path}`}
                >
                  {folder.headerH > 0 && (
                    <button
                      type="button"
                      className="treemap-folder-head"
                      onClick={() => setFocusFolder(folder.path)}
                      onMouseEnter={() => setHoveredItem({ type: 'folder', data: folder })}
                      title={`Drill into ${folder.path} (${folder.fileCount} files)`}
                    >
                      <Folder size={11} />
                      <span className="truncate">{folder.name}</span>
                      <span className="treemap-folder-count">{folder.fileCount}</span>
                    </button>
                  )}
                </div>
              );
            })}

            {layout.files.map((file) => {
              const isSelected = view.selected === file.id;
              const isCycle = view.emphasis.cycleNodes.has(file.id);
              const isSearchMatch = view.emphasis.searchMatches?.has(file.id);
              const isDim = view.emphasis.nodes ? !view.emphasis.nodes.has(file.id) : false;
              const showLabel = file.width >= 56 && file.height >= 26;
              const showMeta = file.width >= 82 && file.height >= 44;

              return (
                <button
                  key={file.id}
                  type="button"
                  data-testid={`treemap-file-${file.label}`}
                  className={`treemap-file ${file.category} ${isSelected ? 'selected' : ''} ${isCycle ? 'cycle' : ''} ${isSearchMatch ? 'search-match' : ''} ${isDim ? 'dim' : ''}`}
                  style={{
                    left: file.x,
                    top: file.y,
                    width: file.width,
                    height: file.height,
                  }}
                  onClick={() => view.onSelect(file.id)}
                  onMouseEnter={() =>
                    setHoveredItem({
                      type: 'file',
                      data: { ...file, isCycle },
                    })
                  }
                  title={`${file.path} · ${file.incoming} in · ${file.outgoing} out`}
                >
                  {showLabel && <span className="treemap-file-name">{file.label}</span>}
                  {showMeta && (
                    <span className="treemap-file-meta">
                      {file.incoming} in · {file.outgoing} out
                    </span>
                  )}
                </button>
              );
            })}

            {hoveredItem && (
              <div className="treemap-tooltip" role="status">
                {hoveredItem.type === 'folder' ? (
                  <>
                    <div className="treemap-tooltip-title">
                      <Folder size={12} />
                      <span className="mono">{hoveredItem.data.path}</span>
                    </div>
                    <div className="treemap-tooltip-stats">
                      <span>{hoveredItem.data.fileCount} files</span>
                      <span>{hoveredItem.data.incoming} incoming</span>
                      <span>{hoveredItem.data.outgoing} outgoing</span>
                    </div>
                    <div className="treemap-tooltip-hint">Click folder header to drill in</div>
                  </>
                ) : (
                  <>
                    <div className="treemap-tooltip-title">
                      <span className={`category-dot ${hoveredItem.data.category}`} />
                      <span className="mono">{hoveredItem.data.path}</span>
                      {hoveredItem.data.isCycle && (
                        <span className="treemap-cycle-badge">
                          <CircleAlert size={11} />
                          Cycle
                        </span>
                      )}
                    </div>
                    <div className="treemap-tooltip-stats">
                      <span>Type: {hoveredItem.data.category}</span>
                      <span>{hoveredItem.data.incoming} incoming</span>
                      <span>{hoveredItem.data.outgoing} outgoing</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="subview-legend">
        <span>{METRIC_LABELS[metric]}</span>
        <span className="muted">·</span>
        <span>Click a folder header to drill in</span>
        <span className="muted">·</span>
        <span>Click a tile to inspect dependencies</span>
      </div>
    </div>
  );
}
