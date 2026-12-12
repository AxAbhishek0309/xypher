import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { toast } from 'sonner';
import {
  computeEmphasis,
  findCycles,
  folderOf,
  hiddenNodes,
  isValidGraph,
} from '../../services/graphModel';
import { ArchitectureGraph } from './ArchitectureGraph';
import { NetworkGraph } from './NetworkGraph';
import { RadialGraph } from './RadialGraph';
import { ModuleGraph } from './ModuleGraph';
import { DependencyMatrix } from './DependencyMatrix';
import { CodebaseTreemap } from './CodebaseTreemap';
import { GraphToolbar } from './GraphToolbar';
import { FileInspector } from './FileInspector';
import { CycleAnalysisPanel } from './CycleAnalysisPanel';

/**
 * Shared interactive dependency workspace for Playground and Explorer.
 * @param {{
 *   graph: any,
 *   repository?: any,
 *   repositories?: any[],
 *   selectedRepositoryId?: string,
 *   onRepositoryChange?: (id: string) => void,
 *   scans?: any[],
 *   selectedScanId?: string,
 *   onScanChange?: (id: string) => void,
 *   initialMode?: string,
 *   initialSelected?: string | null,
 * }} props
 */
export function GraphWorkspace({
  graph,
  repository = null,
  repositories = undefined,
  selectedRepositoryId = '',
  onRepositoryChange = undefined,
  scans = undefined,
  selectedScanId = '',
  onScanChange = undefined,
  initialMode = 'architecture',
  initialSelected = null,
}) {
  const safeGraph = useMemo(
    () => (isValidGraph(graph) ? graph : { nodes: [], edges: [] }),
    [graph],
  );

  const [mode, setMode] = useState(initialMode);
  const [selected, setSelected] = useState(() =>
    initialSelected && safeGraph.nodes.some((n) => n.id === initialSelected)
      ? initialSelected
      : null,
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [direction, setDirection] = useState('all');
  const [focused, setFocused] = useState(false);
  const [showCycles, setShowCycles] = useState(false);
  const [activeCycle, setActiveCycle] = useState(null);
  const [layoutDirection, setLayoutDirection] = useState('LR');
  const [minimap, setMinimap] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [radialRoot, setRadialRoot] = useState(() => safeGraph.nodes[0]?.id ?? '');
  const [expandedFolders, setExpandedFolders] = useState(() => new Set());
  const [overridesByMode, setOverridesByMode] = useState({});
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [fitNonce, setFitNonce] = useState(0);
  const [locateRequest, setLocateRequest] = useState(null);

  // Keep selected and radialRoot valid when graph changes (e.g. switching scans)
  useEffect(() => {
    const ids = new Set(safeGraph.nodes.map((n) => n.id));
    if (selected && !ids.has(selected)) {
      setSelected(null);
      setFocused(false);
    }
    if (!radialRoot || !ids.has(radialRoot)) {
      const preferred =
        safeGraph.nodes.find((n) => n.label === 'App.jsx')?.id ?? safeGraph.nodes[0]?.id ?? '';
      setRadialRoot(preferred);
    }
    setActiveCycle(null);
    setOverridesByMode({});
    setExpandedFolders(new Set());
    setLayoutVersion((v) => v + 1);
  }, [safeGraph]);

  const cycles = useMemo(() => findCycles(safeGraph), [safeGraph]);

  const hidden = useMemo(
    () =>
      hiddenNodes(safeGraph, {
        category,
        focusId: focused ? selected : null,
        direction,
      }),
    [safeGraph, category, focused, selected, direction],
  );

  const emphasis = useMemo(
    () =>
      computeEmphasis(safeGraph, {
        selected,
        direction,
        activeCycle,
        showCycles,
        search,
        cycles,
      }),
    [safeGraph, selected, direction, activeCycle, showCycles, search, cycles],
  );

  const onSelect = useCallback((id) => {
    setSelected(id);
    setActiveCycle(null);
    setInspectorOpen(true);
  }, []);

  const onClearSelection = useCallback(() => {
    setSelected(null);
    setActiveCycle(null);
    setFocused(false);
  }, []);

  const onClearAll = useCallback(() => {
    setSelected(null);
    setActiveCycle(null);
    setFocused(false);
    setShowCycles(false);
    setSearch('');
    setCategory('all');
    setDirection('all');
  }, []);

  const onMove = useCallback(
    (id, position) => {
      setOverridesByMode((prev) => ({
        ...prev,
        [mode]: {
          ...(prev[mode] ?? {}),
          [id]: position,
        },
      }));
    },
    [mode],
  );

  const onResetLayout = useCallback(() => {
    setOverridesByMode((prev) => ({ ...prev, [mode]: {} }));
    if (mode === 'module') {
      setExpandedFolders(new Set());
    }
    setLayoutVersion((v) => v + 1);
    setFitNonce((n) => n + 1);
  }, [mode]);

  const onFitView = useCallback(() => {
    setFitNonce((n) => n + 1);
  }, []);

  const onLocate = useCallback((id) => {
    if (!id) return;
    setLocateRequest({ id, nonce: Date.now() });
  }, []);

  const onToggleFolder = useCallback((folder) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folder)) next.delete(folder);
      else next.add(folder);
      return next;
    });
  }, []);

  const onExpandAllFolders = useCallback((folders) => {
    setExpandedFolders(new Set(folders));
  }, []);

  const onCollapseAllFolders = useCallback(() => {
    setExpandedFolders(new Set());
  }, []);

  const onInspectCycle = useCallback(
    (cycle) => {
      setActiveCycle(cycle);
      setShowCycles(true);
      setCategory('all');
      setFocused(false);
      setSearch('');
      if (cycle?.nodes?.[0]) {
        setSelected(cycle.nodes[0]);
      }
      if (mode === 'module' && cycle?.members?.length) {
        const byId = new Map(safeGraph.nodes.map((n) => [n.id, n]));
        const nextExpanded = new Set(expandedFolders);
        cycle.members.forEach((id) => {
          const node = byId.get(id);
          if (node) nextExpanded.add(folderOf(node));
        });
        setExpandedFolders(nextExpanded);
      }
      setInspectorOpen(true);
    },
    [mode, safeGraph.nodes, expandedFolders],
  );

  const onSetRadialRoot = useCallback((id) => {
    setRadialRoot(id);
    setMode('radial');
    setSelected(id);
  }, []);

  const onExport = useCallback(() => {
    const payload = {
      repository: repository?.name ?? 'sample-repository',
      nodes: safeGraph.nodes,
      edges: safeGraph.edges,
      cycles,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(repository?.name ?? 'xypher').replace(/[^\w.-]+/g, '-')}-dependency-graph.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Dependency graph exported as JSON');
  }, [repository, safeGraph, cycles]);

  const view = useMemo(
    () => ({
      selected,
      hidden,
      emphasis,
      overrides: overridesByMode[mode] ?? {},
      minimap,
      layoutVersion,
      fitNonce,
      locateRequest,
      onSelect,
      onLocate,
      onClear: onClearSelection,
      onMove,
    }),
    [
      selected,
      hidden,
      emphasis,
      overridesByMode,
      mode,
      minimap,
      layoutVersion,
      fitNonce,
      locateRequest,
      onSelect,
      onLocate,
      onClearSelection,
      onMove,
    ],
  );

  const visibleNodeCount = safeGraph.nodes.filter((n) => !hidden.has(n.id)).length;
  const visibleEdgeCount = safeGraph.edges.filter(
    (e) => !hidden.has(e.source) && !hidden.has(e.target),
  ).length;

  const hasActiveFilters = Boolean(
    selected || activeCycle || search.trim() || category !== 'all' || focused || showCycles,
  );

  return (
    <ReactFlowProvider>
      <div className="xypher-workspace-shell" data-testid="graph-workspace">
        <GraphToolbar
          mode={mode}
          onModeChange={setMode}
          repositories={repositories}
          selectedRepositoryId={selectedRepositoryId}
          onRepositoryChange={onRepositoryChange}
          scans={scans}
          selectedScanId={selectedScanId}
          onScanChange={onScanChange}
          search={search}
          onSearchChange={setSearch}
          category={category}
          onCategoryChange={setCategory}
          showCycles={showCycles}
          onToggleCycles={() => {
            setShowCycles((v) => !v);
            setActiveCycle(null);
          }}
          cyclesCount={cycles.length}
          focused={focused}
          onToggleFocus={() => setFocused((v) => !v)}
          selected={selected}
          hasActiveFilters={hasActiveFilters}
          onClearAll={onClearAll}
          onFitView={onFitView}
          onResetLayout={onResetLayout}
          layoutDirection={layoutDirection}
          onToggleLayoutDirection={() =>
            setLayoutDirection((d) => (d === 'LR' ? 'TB' : 'LR'))
          }
          minimap={minimap}
          onToggleMinimap={() => setMinimap((m) => !m)}
          onExport={onExport}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
        />

        <div className={`graph-workspace ${inspectorOpen ? 'with-inspector' : ''}`}>
          {mode === 'architecture' && (
            <ArchitectureGraph
              graph={safeGraph}
              view={view}
              layoutDirection={layoutDirection}
            />
          )}
          {mode === 'network' && <NetworkGraph graph={safeGraph} view={view} />}
          {mode === 'radial' && (
            <RadialGraph
              graph={safeGraph}
              view={view}
              root={radialRoot}
              onRootChange={setRadialRoot}
            />
          )}
          {mode === 'module' && (
            <ModuleGraph
              graph={safeGraph}
              view={view}
              expanded={expandedFolders}
              onToggle={onToggleFolder}
              onExpandAll={onExpandAllFolders}
              onCollapseAll={onCollapseAllFolders}
            />
          )}
          {mode === 'matrix' && <DependencyMatrix graph={safeGraph} view={view} />}
          {mode === 'treemap' && (
            <CodebaseTreemap graph={safeGraph} view={view} resetNonce={layoutVersion} />
          )}

          <FileInspector
            graph={safeGraph}
            selectedId={selected}
            cycles={cycles}
            direction={direction}
            onDirectionChange={setDirection}
            focused={focused}
            onToggleFocus={() => setFocused((v) => !v)}
            onSelectFile={onSelect}
            onInspectCycle={onInspectCycle}
            onSetRadialRoot={onSetRadialRoot}
            onLocateFile={onLocate}
            onClearSelection={onClearSelection}
            onClose={() => setInspectorOpen(false)}
            isOpen={inspectorOpen}
          />
        </div>

        <div className="graph-footer">
          <div className="graph-legend" aria-label="Graph legend">
            <span>
              <i className="entry" />
              Entry
            </span>
            <span>
              <i className="page" />
              Page
            </span>
            <span>
              <i />
              Component
            </span>
            <span>
              <i className="service" />
              Service
            </span>
            <span>
              <i className="utility" />
              Utility
            </span>
            <span>
              <i className="configuration" />
              Config
            </span>
            <span className="legend-divider" aria-hidden="true" />
            <span>
              <i className="edge-incoming" />
              Incoming
            </span>
            <span>
              <i className="edge-outgoing" />
              Outgoing
            </span>
            <span>
              <i className="edge-cycle" />
              Circular
            </span>
          </div>
          <div className="graph-counts" data-testid="graph-counts">
            <span>
              {visibleNodeCount} / {safeGraph.nodes.length} files · {visibleEdgeCount} /{' '}
              {safeGraph.edges.length} dependencies
            </span>
          </div>
        </div>

        <CycleAnalysisPanel
          graph={safeGraph}
          cycles={cycles}
          activeCycle={activeCycle}
          onInspectCycle={onInspectCycle}
          onClearCycle={() => {
            setActiveCycle(null);
            setShowCycles(false);
          }}
          onSelectFile={onSelect}
        />
      </div>
    </ReactFlowProvider>
  );
}
