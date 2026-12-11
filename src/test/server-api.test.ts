import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../server/app.js";
import { buildDependencyGraphFromFiles } from "../../server/services/astParserService.js";
import { analyzeDependencyGraph } from "../../server/services/graphAnalysisService.js";
import {
  fetchGitHubRepositorySource,
  parseGitHubRepoInput,
} from "../../server/services/githubService.js";

describe("Express backend AST parser & GitHub service", () => {
  it("parses ES imports, re-exports, dynamic imports, require(), and ignores external packages", () => {
    const files = [
      {
        path: "src/index.js",
        code: `
          import React from 'react';
          import App from './App';
          export { helper } from './utils';
        `,
      },
      {
        path: "src/App.jsx",
        code: `
          const page = () => import('@/pages/Home');
          const cfg = require('./config.json');
          import './utils/index.ts';
        `,
      },
      {
        path: "src/utils/index.ts",
        code: `import './math'; export const helper = 1;`,
      },
      {
        path: "src/utils/math.ts",
        code: `import '../App'; export const add = (a: number, b: number) => a + b;`,
      },
      {
        path: "src/pages/Home.tsx",
        code: `export default function Home() { return null; }`,
      },
    ];

    const graph = buildDependencyGraphFromFiles(files);
    expect(graph.nodes).toHaveLength(5);
    expect(graph.edges.map((e) => `${e.source}->${e.target}`).sort()).toEqual([
      "src/App.jsx->src/pages/Home.tsx",
      "src/App.jsx->src/utils/index.ts",
      "src/index.js->src/App.jsx",
      "src/index.js->src/utils/index.ts",
      "src/utils/index.ts->src/utils/math.ts",
      "src/utils/math.ts->src/App.jsx",
    ]);

    const analysis = analyzeDependencyGraph(graph);
    expect(analysis.cycles).toHaveLength(1);
    expect(analysis.cycles[0]?.members.sort()).toEqual([
      "src/App.jsx",
      "src/utils/index.ts",
      "src/utils/math.ts",
    ]);
  });

  it("validates GitHub repository inputs and handles GitHub 404, 429, and truncated trees", async () => {
    expect(parseGitHubRepoInput("https://github.com/acme/xypher").fullName).toBe("acme/xypher");
    expect(parseGitHubRepoInput("acme/xypher").url).toBe("https://github.com/acme/xypher");
    expect(() => parseGitHubRepoInput("https://gitlab.com/acme/xypher")).toThrow();

    const notFoundFetch = vi.fn(async () => new Response(JSON.stringify({ message: "Not Found" }), { status: 404 }));
    await expect(
      fetchGitHubRepositorySource("acme/missing", { fetchImpl: notFoundFetch }),
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });

    const rateLimitFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ message: "rate limit" }), {
          status: 403,
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1700000000" },
        }),
    );
    await expect(
      fetchGitHubRepositorySource("acme/ratelimited", { fetchImpl: rateLimitFetch }),
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });

    const okFetch = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.endsWith("/repos/acme/demo")) {
        return new Response(
          JSON.stringify({ default_branch: "main", language: "JavaScript", description: "Demo" }),
          { status: 200 },
        );
      }
      if (s.includes("/branches/main")) {
        return new Response(JSON.stringify({ commit: { sha: "abc1234567" } }), { status: 200 });
      }
      if (s.includes("/git/trees/")) {
        return new Response(
          JSON.stringify({
            truncated: true,
            tree: [
              { type: "blob", path: "src/a.js" },
              { type: "blob", path: "node_modules/pkg/index.js" },
              { type: "blob", path: "README.md" },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response("export const x = 1;", { status: 200 });
    });

    const source = await fetchGitHubRepositorySource("acme/demo", { fetchImpl: okFetch });
    expect(source.truncated).toBe(true);
    expect(source.files).toEqual([{ path: "src/a.js", code: "export const x = 1;" }]);
  });
});

describe("Express API endpoints", () => {
  function createInMemoryModels() {
    const repoStore: any[] = [];
    const scanStore: any[] = [];
    let seq = 1;

    const wrap = (doc: any) => ({
      ...doc,
      save: async () => doc,
      toObject: () => doc,
    });

    const Repository = {
      find: () => ({
        sort: () => ({
          lean: async () => [...repoStore],
        }),
      }),
      findOne: (q: any) => ({
        lean: async () => repoStore.find((r) => r.fullName === q.fullName) ?? null,
      }),
      findById: (id: string) => ({
        lean: async () => repoStore.find((r) => r._id === id) ?? null,
      }),
      create: async (data: any) => {
        const doc = wrap({ _id: `repo-${seq++}`, ...data });
        repoStore.push(doc);
        return doc;
      },
      findOneAndUpdate: async (q: any, update: any) => {
        let doc = repoStore.find((r) => r.fullName === q.fullName);
        if (!doc) {
          doc = wrap({ _id: `repo-${seq++}`, ...update.$set });
          repoStore.push(doc);
        } else {
          Object.assign(doc, update.$set);
        }
        return doc;
      },
      findByIdAndDelete: async (id: string) => {
        const idx = repoStore.findIndex((r) => r._id === id);
        if (idx === -1) return null;
        return repoStore.splice(idx, 1)[0];
      },
    };

    const Scan = {
      find: (q: any = {}) => ({
        sort: () => ({
          limit: () => ({
            lean: async () =>
              q.repositoryId
                ? scanStore.filter((s) => s.repositoryId === q.repositoryId)
                : [...scanStore],
          }),
          lean: async () =>
            q.repositoryId
              ? scanStore.filter((s) => s.repositoryId === q.repositoryId)
              : [...scanStore],
        }),
      }),
      findById: (id: string) => ({
        lean: async () => scanStore.find((s) => s._id === id) ?? null,
      }),
      findOne: (q: any) => ({
        lean: async () =>
          scanStore.find(
            (s) => s._id === q._id && (!q.userId || s.userId === q.userId),
          ) ?? null,
      }),
      create: async (data: any) => {
        const doc = wrap({ _id: `scan-${seq++}`, createdAt: new Date(), ...data });
        scanStore.push(doc);
        return doc;
      },
      deleteMany: async (q: any) => {
        for (let i = scanStore.length - 1; i >= 0; i--) {
          if (scanStore[i].repositoryId === q.repositoryId) scanStore.splice(i, 1);
        }
      },
    };

    const userStore: any[] = [];
    const sessionStore: any[] = [];

    const User = {
      findOne: (q: any) => ({
        lean: async () => userStore.find((u) => u.email === q.email) ?? null,
      }),
      findById: (id: string) => ({
        lean: async () => userStore.find((u) => u._id === id) ?? null,
      }),
      create: async (data: any) => {
        const doc = wrap({ _id: `user-${seq++}`, ...data });
        userStore.push(doc);
        return doc;
      },
    };

    const Session = {
      findOne: (q: any) => ({
        lean: async () => sessionStore.find((s) => s.token === q.token) ?? null,
      }),
      create: async (data: any) => {
        const doc = wrap({ _id: `sess-${seq++}`, ...data });
        sessionStore.push(doc);
        return doc;
      },
      deleteOne: async (q: any) => {
        const idx = sessionStore.findIndex((s) => s.token === q.token);
        if (idx !== -1) sessionStore.splice(idx, 1);
      },
    };

    return { Repository, Scan, User, Session };
  }

  it("reports health and returns 503 when MongoDB is disconnected", async () => {
    const app = createApp({
      checkDb: () => false,
      dbStatus: () => ({ connected: false, state: "disconnected", error: "No URI" }),
    });

    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);
    expect(health.body.database.connected).toBe(false);

    const repos = await request(app).get("/api/repositories");
    expect(repos.status).toBe(503);
    expect(repos.body.code).toBe("BACKEND_UNAVAILABLE");
  });

  it("requires authentication, persists user sessions, and scopes scans per user", async () => {
    const { Repository, Scan, User, Session } = createInMemoryModels();
    const app = createApp({
      Repository,
      Scan,
      User,
      Session,
      checkDb: () => true,
      dbStatus: () => ({ connected: true, state: "connected", error: null }),
      fetchSource: async () => ({
        repository: {
          owner: "acme",
          name: "store",
          fullName: "acme/store",
          url: "https://github.com/acme/store",
          description: "Test repo",
          branch: "main",
          language: "JavaScript",
          commit: "1234567",
        },
        files: [
          { path: "src/a.js", code: `import './b';` },
          { path: "src/b.js", code: `import './a';` },
        ],
        truncated: false,
        warnings: [],
      }),
    });

    // Unauthenticated access rejected
    const unauth = await request(app).get("/api/repositories");
    expect(unauth.status).toBe(401);
    expect(unauth.body.code).toBe("UNAUTHORIZED");

    // Register user & save session
    const reg = await request(app).post("/api/auth/register").send({
      name: "Abhishek",
      email: "abhishek@example.com",
      password: "password123",
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.email).toBe("abhishek@example.com");

    const token = reg.body.token;
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.name).toBe("Abhishek");

    // Authenticated scan persists repository & scan under user
    const scanRes = await request(app)
      .post("/api/scans")
      .set("Authorization", `Bearer ${token}`)
      .send({ repositoryUrl: "https://github.com/acme/store" });

    expect(scanRes.status).toBe(201);
    expect(scanRes.body.graph.nodes).toHaveLength(2);
    expect(scanRes.body.graph.edges).toHaveLength(2);
    expect(scanRes.body.cycles).toHaveLength(1);

    const scanId = scanRes.body.scan.id;
    const graphRes = await request(app)
      .get(`/api/scans/${scanId}/graph`)
      .set("Authorization", `Bearer ${token}`);
    expect(graphRes.status).toBe(200);
    expect(graphRes.body.graph.nodes).toHaveLength(2);

    const listRes = await request(app)
      .get("/api/repositories")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.repositories).toHaveLength(1);
    expect(listRes.body.repositories[0].cycles).toBe(1);

    const missingRes = await request(app)
      .get("/api/scans/nonexistent/graph")
      .set("Authorization", `Bearer ${token}`);
    expect(missingRes.status).toBe(404);

    const badRepoRes = await request(app)
      .post("/api/repositories")
      .set("Authorization", `Bearer ${token}`)
      .send({ repositoryUrl: "not-a-github-url" });
    expect(badRepoRes.status).toBe(400);

    // Logout removes session, login issues a fresh one
    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meAfterLogout.status).toBe(401);

    const loginRes = await request(app).post("/api/auth/login").send({
      email: "abhishek@example.com",
      password: "password123",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
  });
});
