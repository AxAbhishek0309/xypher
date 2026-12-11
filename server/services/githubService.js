import { AppError } from './errors.js';

const SUPPORTED_EXTENSIONS = /\.(js|jsx|ts|tsx|mjs|cjs)$/i;
const IGNORED_SEGMENTS = /(^|\/)(node_modules|dist|build|\.next|\.output|\.git|coverage|vendor)(\/|$)/i;

export function parseGitHubRepoInput(input) {
  if (!input || typeof input !== 'string') {
    throw new AppError('Enter a GitHub repository URL such as https://github.com/owner/repo.', {
      status: 400,
      code: 'INVALID_REPOSITORY',
    });
  }
  const trimmed = input.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  const urlMatch = trimmed.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/i);
  const slugMatch = trimmed.match(/^([\w.-]+)\/([\w.-]+)$/);
  const match = urlMatch || slugMatch;
  if (!match) {
    throw new AppError('Invalid GitHub repository URL. Use https://github.com/owner/repository.', {
      status: 400,
      code: 'INVALID_REPOSITORY',
    });
  }
  const owner = match[1];
  const name = match[2];
  return {
    owner,
    name,
    fullName: `${owner}/${name}`,
    url: `https://github.com/${owner}/${name}`,
  };
}

function githubHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'xypher-codebase-analyzer',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchGitHubJson(url, { token, fetchImpl = fetch } = {}) {
  let res;
  try {
    res = await fetchImpl(url, { headers: githubHeaders(token) });
  } catch (err) {
    throw new AppError('Unable to reach GitHub API.', {
      status: 502,
      code: 'GITHUB_ERROR',
      details: err?.message,
    });
  }

  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  const reset = res.headers?.get?.('x-ratelimit-reset');

  if (res.status === 429 || (res.status === 403 && remaining === '0')) {
    throw new AppError(
      'GitHub API rate limit exceeded. Configure GITHUB_TOKEN on the server or retry later.',
      {
        status: 429,
        code: 'RATE_LIMITED',
        details: { resetAt: reset ? new Date(Number(reset) * 1000).toISOString() : null },
      },
    );
  }

  if (res.status === 404) {
    throw new AppError('GitHub repository or branch was not found (or is private).', {
      status: 404,
      code: 'NOT_FOUND',
    });
  }

  if (!res.ok) {
    let msg = `GitHub API returned HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.message) msg = errBody.message;
    } catch {
      // ignore parse failure
    }
    throw new AppError(msg, { status: 502, code: 'GITHUB_ERROR' });
  }

  return res.json();
}

async function fetchRawFile(owner, name, commitSha, path, { token, fetchImpl = fetch } = {}) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/${encodeURIComponent(commitSha)}/${encodedPath}`;
  const headers = { 'User-Agent': 'xypher-codebase-analyzer' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchImpl(rawUrl, { headers });
  if (res.status === 429 || res.status === 403) {
    const remaining = res.headers?.get?.('x-ratelimit-remaining');
    if (res.status === 429 || remaining === '0') {
      throw new AppError('GitHub rate limit exceeded while downloading source files.', {
        status: 429,
        code: 'RATE_LIMITED',
      });
    }
  }
  if (!res.ok) {
    return null;
  }
  return res.text();
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current], current);
    }
  }
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

export async function fetchGitHubRepositorySource(
  repoInput,
  { token = '', maxFiles = 250, fetchImpl = fetch } = {},
) {
  const parsed = parseGitHubRepoInput(repoInput);
  const repoMeta = await fetchGitHubJson(
    `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}`,
    { token, fetchImpl },
  );

  const branch = repoMeta.default_branch || 'main';
  const branchData = await fetchGitHubJson(
    `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}/branches/${encodeURIComponent(branch)}`,
    { token, fetchImpl },
  );

  const commitSha = branchData?.commit?.sha || branch;
  const treeData = await fetchGitHubJson(
    `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}/git/trees/${encodeURIComponent(commitSha)}?recursive=1`,
    { token, fetchImpl },
  );

  const warnings = [];
  let truncated = Boolean(treeData?.truncated);
  if (truncated) {
    warnings.push('GitHub returned a truncated file tree due to repository size limits.');
  }

  const supportedEntries = (Array.isArray(treeData?.tree) ? treeData.tree : []).filter(
    (entry) =>
      entry.type === 'blob' &&
      SUPPORTED_EXTENSIONS.test(entry.path) &&
      !IGNORED_SEGMENTS.test(entry.path),
  );

  let selectedEntries = supportedEntries;
  if (supportedEntries.length > maxFiles) {
    truncated = true;
    selectedEntries = supportedEntries.slice(0, maxFiles);
    warnings.push(
      `Repository contains ${supportedEntries.length} JS/TS files; analyzed the first ${maxFiles} files.`,
    );
  }

  const contents = await mapWithConcurrency(selectedEntries, 8, async (entry) => {
    const code = await fetchRawFile(parsed.owner, parsed.name, commitSha, entry.path, {
      token,
      fetchImpl,
    });
    return code === null ? null : { path: entry.path, code };
  });

  const files = contents.filter(Boolean);

  return {
    repository: {
      owner: parsed.owner,
      name: parsed.name,
      fullName: parsed.fullName,
      url: parsed.url,
      description: repoMeta.description || '',
      branch,
      language: repoMeta.language || 'JavaScript',
      commit: commitSha.slice(0, 7),
    },
    files,
    truncated,
    warnings,
  };
}
