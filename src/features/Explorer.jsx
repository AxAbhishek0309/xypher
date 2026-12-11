import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  AlertTriangle,
  CircleAlert,
  Database,
  FileCode2,
  RefreshCw,
  ServerOff,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { PageHeader, useDemo } from '../components/repolens/Shared';
import { GraphWorkspace } from '../components/graph/GraphWorkspace';
import {
  fetchBackendRepositories,
  fetchRepositoryScans,
  fetchScanGraph,
  isBackendConfigured,
} from '../services/backendGraphService';
import { getSampleGraphData } from '../services/sampleGraphService';

export default function Explorer({ scanId = 'scan-001' }) {
  const demo = useDemo();
  const navigate = useNavigate();
  const backendConfigured = isBackendConfigured();

  const [activeScanId, setActiveScanId] = useState(scanId);
  const [status, setStatus] = useState(backendConfigured ? 'loading' : 'sample');
  const [errorInfo, setErrorInfo] = useState(null);
  const [payload, setPayload] = useState(() =>
    backendConfigured ? null : getSampleGraphData(),
  );
  const [backendRepos, setBackendRepos] = useState([]);
  const [backendScans, setBackendScans] = useState([]);
  const [selectedRepoId, setSelectedRepoId] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setActiveScanId(scanId);
  }, [scanId]);

  const loadFromBackend = useCallback(
    async (targetScanId, signal) => {
      setStatus('loading');
      setErrorInfo(null);
      try {
        const result = await fetchScanGraph(targetScanId, { signal });
        if (signal?.aborted) return;
        setPayload(result);
        setStatus(result.isEmpty ? 'empty' : 'ready');
        if (result.repository?.id) {
          setSelectedRepoId(result.repository.id);
        }
      } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) return;
        setPayload(null);
        setErrorInfo({
          code: err?.code || 'API_ERROR',
          message: err?.message || 'Failed to load repository dependency graph.',
        });
        setStatus('error');
      }
    },
    [],
  );

  useEffect(() => {
    if (!backendConfigured) {
      setStatus('sample');
      setPayload(getSampleGraphData());
      return;
    }

    // In live MongoDB mode, 'scan-001' is only a placeholder route param when no scans exist yet.
    if (activeScanId === 'scan-001') {
      const firstRealScanId = demo?.scans?.[0]?.id;
      if (firstRealScanId && firstRealScanId !== 'scan-001') {
        setActiveScanId(firstRealScanId);
        return;
      }
      setPayload({ graph: { nodes: [], edges: [] }, isEmpty: true });
      setStatus('empty');
      return;
    }

    const controller = new AbortController();
    loadFromBackend(activeScanId, controller.signal);

    return () => controller.abort();
  }, [backendConfigured, activeScanId, reloadNonce, loadFromBackend, demo?.scans]);

  useEffect(() => {
    if (!backendConfigured) return;
    const controller = new AbortController();
    fetchBackendRepositories({ signal: controller.signal })
      .then((repos) => {
        if (!controller.signal.aborted) setBackendRepos(repos);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [backendConfigured]);

  useEffect(() => {
    if (!backendConfigured) return;
    const controller = new AbortController();
    fetchRepositoryScans(selectedRepoId || undefined, { signal: controller.signal })
      .then((scansList) => {
        if (!controller.signal.aborted) setBackendScans(scansList);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [backendConfigured, selectedRepoId]);

  const sampleMeta = useMemo(() => getSampleGraphData(), []);
  const activeGraph = payload?.graph ?? { nodes: [], edges: [] };
  const activeRepo = payload?.repository ?? sampleMeta.repository;

  const handleScanChange = (nextScanId) => {
    setActiveScanId(nextScanId);
    if (navigate) {
      navigate({ to: '/app/explorer/$scanId', params: { scanId: nextScanId } }).catch(() => {});
    }
  };

  const handleRepoChange = async (repoId) => {
    setSelectedRepoId(repoId);
    if (!backendConfigured) return;
    try {
      const repoScans = await fetchRepositoryScans(repoId);
      setBackendScans(repoScans);
      if (repoScans[0]?.id) {
        handleScanChange(repoScans[0].id);
      }
    } catch {
      // Errors on scan switch are handled when fetching the scan graph
    }
  };

  return (
    <div className="explorer-content" data-testid="explorer-page">
      <PageHeader
        title="Dependency explorer"
        subtitle="Trace imports, inspect modules, and analyze circular dependencies."
      >
        {status === 'sample' ? (
          <span className="demo-banner-badge" data-testid="explorer-sample-badge">
            <Database size={12} />
            DEMO REPOSITORY — SAMPLE DATA · {activeGraph.nodes.length} files
          </span>
        ) : status === 'ready' ? (
          <span className="status">
            {activeRepo?.name || 'Repository scan'} · {activeGraph.nodes.length} files
          </span>
        ) : null}
      </PageHeader>

      {status === 'sample' && (
        <div className="explorer-banner info" role="status" data-testid="backend-unavailable-banner">
          <ServerOff size={15} />
          <div>
            <strong>Backend connectivity unavailable.</strong> No{' '}
            <code className="mono">VITE_API_BASE_URL</code> is configured for live GitHub scans.
            Showing clearly labelled sample data (
            <span className="mono">{activeRepo.name}</span>, {activeGraph.nodes.length} files ·{' '}
            {activeGraph.edges.length} dependencies).
          </div>
          <Button asChild size="sm" variant="outline" className="ml-auto shrink-0">
            <Link to="/playground">Open Public Playground</Link>
          </Button>
        </div>
      )}

      {status === 'ready' && (payload?.truncated || payload?.warnings?.length > 0) && (
        <div className="explorer-banner warning" role="alert" data-testid="explorer-warning">
          <AlertTriangle size={15} />
          <div>
            <strong>Incomplete repository tree.</strong>{' '}
            {payload.warnings[0] ||
              'The repository tree was truncated due to size limits. Some files may be missing.'}
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div className="explorer-state-panel" data-testid="explorer-loading">
          <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-8 w-40" />
          </div>
          <Skeleton className="h-[520px] w-full rounded-lg" />
        </div>
      )}

      {status === 'error' && (
        <div className="explorer-state-panel error" role="alert" data-testid="explorer-error">
          <CircleAlert size={28} className="text-destructive mx-auto mb-3" />
          <h2>
            {errorInfo?.code === 'RATE_LIMITED'
              ? 'GitHub API rate limit reached'
              : errorInfo?.code === 'INVALID_REPOSITORY'
                ? 'Invalid repository'
                : errorInfo?.code === 'NOT_FOUND'
                  ? 'Scan or repository not found'
                  : 'Unable to load repository scan'}
          </h2>
          <p className="muted text-xs mt-2 max-w-md mx-auto">{errorInfo?.message}</p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            <Button
              type="button"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              data-testid="explorer-retry"
            >
              <RefreshCw size={13} />
              Retry scan load
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/playground">Explore Sample Playground</Link>
            </Button>
          </div>
        </div>
      )}

      {status === 'empty' && (
        <div className="explorer-state-panel" data-testid="explorer-empty">
          <FileCode2 size={28} className="muted mx-auto mb-3" />
          <h2>No supported files found</h2>
          <p className="muted text-xs mt-2 max-w-md mx-auto">
            This repository scan returned 0 supported JavaScript or TypeScript modules to build a
            dependency graph.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5">
            <Button asChild size="sm" variant="outline">
              <Link to="/app/repositories">Back to repositories</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/playground">View Sample Playground</Link>
            </Button>
          </div>
        </div>
      )}

      {(status === 'ready' || status === 'sample') && (
        <GraphWorkspace
          graph={activeGraph}
          repository={activeRepo}
          repositories={backendConfigured ? backendRepos : undefined}
          selectedRepositoryId={selectedRepoId}
          onRepositoryChange={handleRepoChange}
          scans={backendConfigured ? backendScans : demo?.scans}
          selectedScanId={activeScanId}
          onScanChange={handleScanChange}
          initialMode="architecture"
        />
      )}
    </div>
  );
}
