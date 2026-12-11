import { request, isBackendConfigured, ApiError, getSessionToken, setSessionToken } from './api';
import { CATEGORIES, isValidGraph } from './graphModel';

export async function registerUser({ name, email, password }) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  if (data?.token) setSessionToken(data.token);
  return data;
}

export async function loginUser({ email, password }) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data?.token) setSessionToken(data.token);
  return data;
}

export async function fetchCurrentUser({ signal } = {}) {
  if (!getSessionToken()) return null;
  const data = await request('/auth/me', { signal });
  return data?.user ?? null;
}

export async function logoutUser() {
  try {
    if (getSessionToken()) {
      await request('/auth/logout', { method: 'POST' });
    }
  } finally {
    setSessionToken('');
  }
}

function inferCategory(node) {
  if (node.category && CATEGORIES.includes(node.category)) return node.category;
  const path = (node.path || node.label || '').toLowerCase();
  if (/(^|\/)(main|index|app|server)\.(js|jsx|ts|tsx)$/.test(path)) return 'entry';
  if (/(^|\/)(pages|routes|views)\//.test(path)) return 'page';
  if (/(^|\/)(services|api)\//.test(path)) return 'service';
  if (/(^|\/)(config|constants|theme|vite\.config|tsconfig)/.test(path)) return 'configuration';
  if (/(^|\/)(utils|helpers|hooks|store|lib)\//.test(path)) return 'utility';
  return 'component';
}

export function normalizeBackendGraph(rawGraph) {
  const rawNodes = Array.isArray(rawGraph?.nodes) ? rawGraph.nodes : [];
  const rawEdges = Array.isArray(rawGraph?.edges) ? rawGraph.edges : [];

  const nodes = rawNodes
    .filter((n) => n && (n.id || n.path || n.label))
    .map((n) => {
      const path = String(n.path || n.id || n.label);
      const label = String(n.label || path.split('/').pop() || path);
      return {
        id: String(n.id || path),
        label,
        path,
        category: inferCategory({ ...n, path, label }),
      };
    });

  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = rawEdges
    .filter((e) => e && e.source && e.target && nodeIds.has(String(e.source)) && nodeIds.has(String(e.target)))
    .map((e, index) => ({
      id: String(e.id || `${e.source}-${e.target}-${index}`),
      source: String(e.source),
      target: String(e.target),
      type: e.type || 'import',
    }));

  const normalized = { nodes, edges };
  if (!isValidGraph(normalized)) {
    throw new ApiError('Backend returned an invalid dependency graph payload.', {
      code: 'INVALID_GRAPH',
    });
  }
  return normalized;
}

export async function fetchBackendRepositories({ signal } = {}) {
  const data = await request('/repositories', { signal });
  return Array.isArray(data?.repositories) ? data.repositories : Array.isArray(data) ? data : [];
}

export async function fetchRepositoryScans(repositoryId, { signal } = {}) {
  const path = repositoryId
    ? `/repositories/${encodeURIComponent(repositoryId)}/scans`
    : '/scans';
  const data = await request(path, { signal });
  return Array.isArray(data?.scans) ? data.scans : Array.isArray(data) ? data : [];
}

export async function fetchScanGraph(scanId, { signal } = {}) {
  const data = await request(`/scans/${encodeURIComponent(scanId)}/graph`, { signal });
  const graph = normalizeBackendGraph(data?.graph ?? data);

  const warnings = Array.isArray(data?.warnings) ? [...data.warnings] : [];
  const truncated = Boolean(data?.truncated || data?.incompleteTree);
  if (truncated && warnings.length === 0) {
    warnings.push(
      'Repository file tree exceeded GitHub API limits and was truncated. Some files or imports may be omitted.',
    );
  }

  return {
    repository: data?.repository ?? null,
    scan: data?.scan ?? { id: scanId },
    graph,
    isEmpty: graph.nodes.length === 0,
    truncated,
    warnings,
    isSample: false,
  };
}

export async function connectBackendRepository(repositoryUrl, { signal } = {}) {
  const data = await request('/repositories', {
    method: 'POST',
    body: JSON.stringify({ repositoryUrl }),
    signal,
  });
  return data?.repository ?? data;
}

export async function triggerRepositoryScan(input, { signal } = {}) {
  const body =
    typeof input === 'string'
      ? { repositoryUrl: input }
      : { repositoryId: input?.id, repositoryUrl: input?.url };
  return request('/scans', {
    method: 'POST',
    body: JSON.stringify(body),
    signal,
  });
}

export { isBackendConfigured };
