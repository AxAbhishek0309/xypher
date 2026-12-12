import { Router } from 'express';
import { getDbStatus, isDbConnected } from '../config/db.js';
import { RepositoryModel } from '../models/Repository.js';
import { ScanModel } from '../models/Scan.js';
import { UserModel } from '../models/User.js';
import { SessionModel } from '../models/Session.js';
import {
  fetchGitHubRepositorySource,
  parseGitHubRepoInput,
} from '../services/githubService.js';
import { buildDependencyGraphFromFiles } from '../services/astParserService.js';
import { analyzeDependencyGraph } from '../services/graphAnalysisService.js';
import {
  generateSessionToken,
  hashPassword,
  sessionExpiryDate,
  verifyPassword,
} from '../services/authService.js';
import { AppError } from '../services/errors.js';

function formatIstTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })} IST`;
}

function formatUser(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    name: obj.name,
    email: obj.email,
  };
}

function formatRepo(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    owner: obj.owner,
    name: obj.name,
    fullName: obj.fullName,
    url: obj.url,
    description: obj.description || '',
    branch: obj.branch || 'main',
    language: obj.language || 'JavaScript',
    commit: obj.commit || '—',
    files: obj.files ?? 0,
    dependencies: obj.dependencies ?? 0,
    cycles: obj.cycles ?? 0,
    health: obj.health ?? 100,
    latestScanId: obj.latestScanId || null,
    scan: obj.lastScannedAt ? formatIstTimestamp(obj.lastScannedAt) : 'Not scanned',
  };
}

function formatScanSummary(doc, repositoryNameFallback = '') {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    repositoryId: obj.repositoryId ? String(obj.repositoryId) : null,
    repo: obj.repo || repositoryNameFallback,
    owner: obj.owner || '',
    branch: obj.branch || 'main',
    commit: obj.commit || '—',
    status: obj.status || 'Completed',
    duration: `${((obj.durationMs || 0) / 1000).toFixed(2)}s`,
    files: obj.files ?? 0,
    dependencies: obj.dependencies ?? 0,
    cycles: obj.cycles ?? 0,
    health: obj.health ?? 100,
    truncated: Boolean(obj.truncated),
    warnings: obj.warnings || [],
    time: obj.createdAt ? formatIstTimestamp(obj.createdAt) : 'Just now',
  };
}

function extractBearerToken(req) {
  const header = req.headers?.authorization || '';
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

export function createApiRouter({
  Repository = RepositoryModel,
  Scan = ScanModel,
  User = UserModel,
  Session = SessionModel,
  fetchSource = fetchGitHubRepositorySource,
  checkDb = isDbConnected,
  dbStatus = getDbStatus,
  enforceAuth = true,
  config = {},
} = {}) {
  const router = Router();

  function requireDb(_req, _res, next) {
    if (!checkDb()) {
      return next(
        new AppError(
          'MongoDB is not connected. Configure MONGODB_URI in .env to enable repository and scan persistence.',
          { status: 503, code: 'BACKEND_UNAVAILABLE' },
        ),
      );
    }
    return next();
  }

  async function requireAuth(req, _res, next) {
    if (!enforceAuth) return next();
    try {
      const token = extractBearerToken(req);
      if (!token) {
        throw new AppError('Authentication required. Please sign in.', {
          status: 401,
          code: 'UNAUTHORIZED',
        });
      }
      const session = await Session.findOne({ token }).lean();
      if (!session || (session.expiresAt && new Date(session.expiresAt) <= new Date())) {
        throw new AppError('Session expired or invalid. Please sign in again.', {
          status: 401,
          code: 'UNAUTHORIZED',
        });
      }
      const user = await User.findById(session.userId).lean();
      if (!user) {
        throw new AppError('User account not found.', {
          status: 401,
          code: 'UNAUTHORIZED',
        });
      }
      req.user = formatUser(user);
      req.sessionToken = token;
      return next();
    } catch (err) {
      return next(err);
    }
  }

  router.get('/health', (_req, res) => {
    const db = dbStatus();
    res.json({
      ok: true,
      service: 'xypher-api',
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  // Authentication & MongoDB-persisted user sessions
  router.post('/auth/register', requireDb, async (req, res, next) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '')
        .trim()
        .toLowerCase();
      const password = String(req.body?.password || '');

      if (!name || !email || !email.includes('@')) {
        throw new AppError('Enter your name and a valid email address.', {
          status: 400,
          code: 'INVALID_INPUT',
        });
      }
      if (password.length < 8) {
        throw new AppError('Password must be at least 8 characters.', {
          status: 400,
          code: 'INVALID_INPUT',
        });
      }

      const existing = await User.findOne({ email }).lean();
      if (existing) {
        throw new AppError('An account with this email already exists.', {
          status: 409,
          code: 'EMAIL_EXISTS',
        });
      }

      const user = await User.create({
        name,
        email,
        passwordHash: hashPassword(password),
      });

      const token = generateSessionToken();
      await Session.create({
        token,
        userId: user._id,
        expiresAt: sessionExpiryDate(7),
      });

      res.status(201).json({ token, user: formatUser(user) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/auth/login', requireDb, async (req, res, next) => {
    try {
      const email = String(req.body?.email || '')
        .trim()
        .toLowerCase();
      const password = String(req.body?.password || '');

      if (!email || !password) {
        throw new AppError('Email and password are required.', {
          status: 400,
          code: 'INVALID_INPUT',
        });
      }

      const user = await User.findOne({ email }).lean();
      if (!user || !verifyPassword(password, user.passwordHash)) {
        throw new AppError('Invalid email or password.', {
          status: 401,
          code: 'INVALID_CREDENTIALS',
        });
      }

      const token = generateSessionToken();
      await Session.create({
        token,
        userId: user._id,
        expiresAt: sessionExpiryDate(7),
      });

      res.json({ token, user: formatUser(user) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/auth/me', requireDb, requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/auth/logout', requireDb, async (req, res, next) => {
    try {
      const token = extractBearerToken(req);
      if (token) {
        await Session.deleteOne({ token });
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/repositories', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user ? { userId: req.user.id } : {};
      const repos = await Repository.find(filter).sort({ updatedAt: -1 }).lean();
      res.json({ repositories: repos.map(formatRepo) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/repositories', requireDb, requireAuth, async (req, res, next) => {
    try {
      const urlInput = req.body?.url || req.body?.repositoryUrl;
      const parsed = parseGitHubRepoInput(urlInput);
      const userId = req.user?.id ?? null;

      const existing = await Repository.findOne({ userId, fullName: parsed.fullName }).lean();
      if (existing) {
        return res.status(409).json({
          error: 'This repository is already connected.',
          code: 'DUPLICATE_REPOSITORY',
          repository: formatRepo(existing),
        });
      }

      const created = await Repository.create({
        userId,
        owner: parsed.owner,
        name: parsed.name,
        fullName: parsed.fullName,
        url: parsed.url,
        description: `Connected GitHub repository (${parsed.fullName}). Run a scan to analyze dependencies.`,
      });

      return res.status(201).json({ repository: formatRepo(created) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/repositories/:id', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user
        ? { _id: req.params.id, userId: req.user.id }
        : { _id: req.params.id };
      const repo = await Repository.findOne(filter).lean();
      if (!repo) {
        throw new AppError('Repository not found.', { status: 404, code: 'NOT_FOUND' });
      }
      const scans = await Scan.find({ repositoryId: repo._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
      res.json({
        repository: formatRepo(repo),
        scans: scans.map((s) => formatScanSummary(s, repo.name)),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/repositories/:id/scans', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user
        ? { repositoryId: req.params.id, userId: req.user.id }
        : { repositoryId: req.params.id };
      const scans = await Scan.find(filter).sort({ createdAt: -1 }).limit(25).lean();
      res.json({ scans: scans.map((s) => formatScanSummary(s)) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/repositories/:id', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user
        ? { _id: req.params.id, userId: req.user.id }
        : { _id: req.params.id };
      const deleted = await Repository.findOneAndDelete(filter);
      if (!deleted) {
        throw new AppError('Repository not found.', { status: 404, code: 'NOT_FOUND' });
      }
      await Scan.deleteMany({ repositoryId: deleted._id });
      res.json({ deleted: true, id: String(deleted._id) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/scans', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user ? { userId: req.user.id } : {};
      const scans = await Scan.find(filter).sort({ createdAt: -1 }).limit(30).lean();
      res.json({ scans: scans.map((s) => formatScanSummary(s)) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/scans', requireDb, requireAuth, async (req, res, next) => {
    const started = Date.now();
    try {
      const { repositoryUrl, repositoryId } = req.body || {};
      const userId = req.user?.id ?? null;
      let targetInput = repositoryUrl;

      if (repositoryId) {
        const filter = req.user
          ? { _id: repositoryId, userId: req.user.id }
          : { _id: repositoryId };
        const existingRepo = await Repository.findOne(filter);
        if (!existingRepo) {
          throw new AppError('Repository not found.', { status: 404, code: 'NOT_FOUND' });
        }
        targetInput = existingRepo.url || existingRepo.fullName;
      }

      if (!targetInput) {
        throw new AppError('Provide repositoryUrl or repositoryId to run a scan.', {
          status: 400,
          code: 'INVALID_REPOSITORY',
        });
      }

      const sourceData = await fetchSource(targetInput, {
        token: config.githubToken,
        maxFiles: config.maxFilesPerScan || 250,
      });

      const graph = buildDependencyGraphFromFiles(sourceData.files);
      const analysis = analyzeDependencyGraph(graph);
      const durationMs = Date.now() - started;

      const repoDoc = await Repository.findOneAndUpdate(
        { userId, fullName: sourceData.repository.fullName },
        {
          $set: {
            userId,
            owner: sourceData.repository.owner,
            name: sourceData.repository.name,
            fullName: sourceData.repository.fullName,
            url: sourceData.repository.url,
            description: sourceData.repository.description,
            branch: sourceData.repository.branch,
            language: sourceData.repository.language,
            commit: sourceData.repository.commit,
            files: analysis.stats.files,
            dependencies: analysis.stats.dependencies,
            cycles: analysis.stats.cycles,
            health: analysis.stats.health,
            lastScannedAt: new Date(),
          },
        },
        { new: true, upsert: true },
      );

      const scanDoc = await Scan.create({
        userId,
        repositoryId: repoDoc._id,
        repo: repoDoc.name,
        owner: repoDoc.owner,
        branch: repoDoc.branch,
        commit: repoDoc.commit,
        status: 'Completed',
        durationMs,
        files: analysis.stats.files,
        dependencies: analysis.stats.dependencies,
        cycles: analysis.stats.cycles,
        health: analysis.stats.health,
        truncated: sourceData.truncated,
        warnings: sourceData.warnings,
        graph,
        cycleDetails: analysis.cycles,
      });

      repoDoc.latestScanId = String(scanDoc._id);
      await repoDoc.save();

      res.status(201).json({
        repository: formatRepo(repoDoc),
        scan: formatScanSummary(scanDoc),
        graph,
        cycles: analysis.cycles,
        truncated: sourceData.truncated,
        warnings: sourceData.warnings,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/scans/:scanId/graph', requireDb, requireAuth, async (req, res, next) => {
    try {
      const filter = req.user
        ? { _id: req.params.scanId, userId: req.user.id }
        : { _id: req.params.scanId };
      const scan = await Scan.findOne(filter).lean();
      if (!scan) {
        throw new AppError('Scan not found.', { status: 404, code: 'NOT_FOUND' });
      }
      const repo = scan.repositoryId
        ? await Repository.findById(scan.repositoryId).lean()
        : null;

      res.json({
        repository: repo
          ? formatRepo(repo)
          : { name: scan.repo, owner: scan.owner, branch: scan.branch },
        scan: formatScanSummary(scan),
        graph: scan.graph || { nodes: [], edges: [] },
        cycles: scan.cycleDetails || [],
        truncated: Boolean(scan.truncated),
        warnings: scan.warnings || [],
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
