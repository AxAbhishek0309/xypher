import {
  Search,
  CircleAlert,
  Crosshair,
  Maximize,
  RotateCcw,
  X,
  Download,
  Map as MapIcon,
  Network,
  GitFork,
  Orbit,
  FolderTree,
  Grid3x3,
  LayoutGrid,
  ArrowLeftRight,
  PanelRight,
} from 'lucide-react';
import { Button } from '../ui/button';
import { CATEGORIES } from '../../services/graphModel';

export const VISUALIZATION_MODES = [
  { id: 'architecture', label: 'Architecture', icon: GitFork },
  { id: 'network', label: 'Network', icon: Network },
  { id: 'radial', label: 'Radial', icon: Orbit },
  { id: 'module', label: 'Module', icon: FolderTree },
  { id: 'matrix', label: 'Matrix', icon: Grid3x3 },
  { id: 'treemap', label: 'Treemap', icon: LayoutGrid },
];

export function GraphToolbar({
  mode,
  onModeChange,
  repositories,
  selectedRepositoryId,
  onRepositoryChange,
  scans,
  selectedScanId,
  onScanChange,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  showCycles,
  onToggleCycles,
  cyclesCount,
  focused,
  onToggleFocus,
  selected,
  hasActiveFilters,
  onClearAll,
  onFitView,
  onResetLayout,
  layoutDirection,
  onToggleLayoutDirection,
  minimap,
  onToggleMinimap,
  onExport,
  inspectorOpen,
  onToggleInspector,
}) {
  const isCanvasMode =
    mode === 'architecture' || mode === 'network' || mode === 'radial' || mode === 'module';

  return (
    <div className="graph-toolbar" role="toolbar" aria-label="Dependency visualization controls">
      <div className="toolbar-row toolbar-modes-row">
        <div className="mode-switcher" role="tablist" aria-label="Visualization mode">
          {VISUALIZATION_MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`mode-${id}`}
                className={`mode-tab ${active ? 'active' : ''}`}
                onClick={() => onModeChange(id)}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {(repositories?.length > 0 || scans?.length > 0) && (
          <div className="toolbar-selectors">
            {repositories?.length > 0 && (
              <select
                aria-label="Repository selector"
                value={selectedRepositoryId}
                onChange={(e) => onRepositoryChange?.(e.target.value)}
              >
                {repositories.map((repo) => (
                  <option key={repo.id} value={repo.id}>
                    {repo.owner ? `${repo.owner}/${repo.name}` : repo.name}
                  </option>
                ))}
              </select>
            )}
            {scans?.length > 0 && (
              <select
                aria-label="Scan selector"
                value={selectedScanId}
                onChange={(e) => onScanChange?.(e.target.value)}
              >
                {scans.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.time || s.createdAt || s.id}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      <div className="toolbar-row toolbar-controls-row">
        <div className="search-field toolbar-search">
          <Search size={13} />
          <input
            aria-label="Search files"
            placeholder="Search files or paths…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={12} />
            </button>
          )}
        </div>

        <select
          aria-label="Category filter"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((type) => (
            <option key={type} value={type}>
              {type[0].toUpperCase() + type.slice(1)}
            </option>
          ))}
        </select>

        <Button
          type="button"
          size="sm"
          variant={showCycles ? 'default' : 'outline'}
          onClick={onToggleCycles}
          aria-pressed={showCycles}
          data-testid="toggle-cycles"
        >
          <CircleAlert size={13} />
          <span>Cycles ({cyclesCount})</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant={focused ? 'default' : 'outline'}
          onClick={onToggleFocus}
          disabled={!selected && !focused}
          aria-pressed={focused}
          title={selected ? 'Isolate connected files' : 'Select a file first to enable focus mode'}
          data-testid="toggle-focus"
        >
          <Crosshair size={13} />
          <span>Focus</span>
        </Button>

        {mode === 'architecture' && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onToggleLayoutDirection}
            title="Switch layout orientation"
            aria-label={`Layout direction ${layoutDirection}`}
          >
            <ArrowLeftRight size={13} />
            <span>{layoutDirection === 'LR' ? 'Left → Right' : 'Top → Bottom'}</span>
          </Button>
        )}

        <div className="toolbar-actions-group">
          {hasActiveFilters && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClearAll}
              data-testid="clear-selection"
            >
              <X size={13} />
              <span>Clear</span>
            </Button>
          )}

          {isCanvasMode && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onFitView}
              title="Fit graph to screen"
              aria-label="Fit to screen"
              data-testid="fit-to-screen"
            >
              <Maximize size={13} />
              <span className="hidden sm:inline">Fit</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onResetLayout}
            title="Reset layout positions"
            aria-label="Reset layout"
            data-testid="reset-layout"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset</span>
          </Button>

          {isCanvasMode && (
            <Button
              type="button"
              size="icon"
              variant={minimap ? 'secondary' : 'outline'}
              onClick={onToggleMinimap}
              title="Toggle minimap"
              aria-label="Toggle minimap"
              aria-pressed={minimap}
            >
              <MapIcon size={14} />
            </Button>
          )}

          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onExport}
            title="Export dependency graph JSON"
            aria-label="Export graph"
          >
            <Download size={14} />
          </Button>

          <Button
            type="button"
            size="sm"
            variant={inspectorOpen ? 'secondary' : 'outline'}
            onClick={onToggleInspector}
            aria-label={inspectorOpen ? 'Close file inspector' : 'Open file inspector'}
            data-testid="toggle-inspector"
          >
            <PanelRight size={14} />
            <span className="hidden md:inline">Inspector</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
