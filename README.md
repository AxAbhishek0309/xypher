# XYPHER

Codebase intelligence and interactive dependency visualization platform built with the **MERN** stack (**MongoDB**, **Express.js**, **React.js**, **Node.js**) and **TanStack Start**.

XYPHER turns JavaScript and TypeScript repositories into interactive dependency graphs—helping developers trace imports, inspect module relationships, and uncover circular dependencies without blind spots.

---

## Features and Functionality

### Public Interactive Playground (`/playground`)
- Accessible without authentication using the built-in 28-file, 41-edge sample JavaScript repository (`acme/storefront-web`), clearly badged as `DEMO REPOSITORY — SAMPLE DATA`.
- Includes two intentional circular dependency chains (`App.jsx → Router.jsx → Dashboard.jsx → Analytics.jsx → App.jsx` and `authService.js → store.js → useAuth.js → authService.js`) detected dynamically via Tarjan's strongly connected component (SCC) algorithm.

### Six Synchronized Visualization Modes
1. **Architecture View**: Deterministic hierarchical layered layout (`LR` / `TB`) powered by Dagre.
2. **Network View**: Deterministic Fruchterman–Reingold force-directed layout sized by node degree.
3. **Radial View**: Breadth-first concentric rings around any selectable root file with directional arrows.
4. **Module View**: Directory-grouped containers with expandable/collapsible folder modules and aggregated cross-module edges.
5. **Dependency Matrix**: Source-to-target adjacency matrix derived directly from graph edges, with sticky headers, row/column highlighting, search highlighting, circular dependency markers, and clickable cell relationship inspection.
6. **Codebase Treemap**: Squarified directory treemap sized by real graph metrics (total connections, incoming imports, outgoing imports, or equal file count), featuring folder drill-down, breadcrumbs, and hover tooltips.

### Shared Graph Toolbar, File Inspector & Cycle Analysis
- **Shared Toolbar**: Switch visualization modes, search files/paths, filter by category, isolate neighborhood connections (`Focus`), toggle cycle highlighting, fit to screen, reset layout, toggle minimap, and export graph JSON.
- **File Inspector**: Displays file name, full path, category, incoming/outgoing dependency counts, clickable importer/import lists, circular dependency status, and cycle chains without resetting layout or viewport.
- **Circular Dependency Analysis**: Lists all detected cycles/SCCs, distinguishes simple cycles, self-imports, and strongly connected components, and focuses any cycle across all views.

### Backend GitHub AST Pipeline (`/server`)
- Connects public GitHub repositories via REST API, fetches repository file trees, parses `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, and `.cjs` imports using the TypeScript Compiler AST (`typescript`), builds the internal dependency graph, detects cycles, and persists repositories, scans, and graphs in **MongoDB**.
- Explicitly handles invalid repository URLs (`400`), missing/private repositories (`404`), GitHub rate limits (`429`), incomplete/oversized file trees (`truncated`), empty repositories, and unavailable database connections (`503`).

---

## Technologies Used

- **MongoDB & Mongoose**: Persistence for connected repositories, scan summaries, dependency graphs, and detected cycle metadata.
- **Express.js & Node.js**: REST API server (`server/`), GitHub API integration, AST import parser (`typescript`), CORS, and structured error handling.
- **React.js & TanStack Start / TanStack Router**: Full-stack React UI, file-based routing (`/`, `/playground`, `/login`, `/register`, `/app/*`), and SSR.
- **React Flow (`@xyflow/react`) & Dagre (`@dagrejs/dagre`)**: Interactive canvas pan/zoom/minimap and deterministic graph layouts.
- **Tailwind CSS & Radix/shadcn UI**: Minimal developer-tool design system (`#B7F36B` electric lime accent, neutral surfaces, semantic status tokens).
- **Vitest, Testing Library & Supertest**: Automated unit, component, routing, and Express API tests.

---

## Application Architecture

```text
GitHub Repository
  → GitHub REST API (server/services/githubService.js)
  → Repository File Tree & Raw Source Fetch (truncation & rate-limit aware)
  → JS/TS AST Import Parser (server/services/astParserService.js)
  → Internal Dependency Graph & Tarjan Cycle Analysis (server/services/graphAnalysisService.js)
  → MongoDB Persistence (server/models/Repository.js, Scan.js)
  → Express REST API (server/routes/api.js)
  → React Visualization Workspace (src/components/graph/*, src/features/Explorer.jsx)
```

### Key Directories
- `src/routes/` — TanStack Router file routes (`/`, `/playground`, `/app/explorer/$scanId`, etc.)
- `src/features/` — Page features (`Landing.jsx`, `Playground.jsx`, `Explorer.jsx`, `Overview.jsx`, `Repositories.jsx`, `Scans.jsx`, `Settings.jsx`)
- `src/components/graph/` — Shared graph workspace, toolbar, file inspector, cycle panel, and all 6 visualization modes
- `src/services/` — Pure graph model & layouts (`graphModel.js`, `graphLayouts.js`), `sampleGraphService.js`, and `backendGraphService.js`
- `server/` — Express API, Mongoose models, GitHub fetcher, and AST parser
- `src/test/` — Vitest unit, UI, routing, backend API, and fallback tests

---

## Setup and Installation

### Prerequisites
- Node.js 20+ and npm
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Install Dependencies
```sh
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your MongoDB Atlas URI:
```sh
cp .env.example .env
```

```env
PORT=4000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/xypher?retryWrites=true&w=majority
CORS_ORIGIN=http://localhost:3000
MAX_FILES_PER_SCAN=250
# Optional server-only GitHub token for higher rate limits (never prefix with VITE_)
GITHUB_TOKEN=
# Enable frontend -> Express backend integration
VITE_API_BASE_URL=http://localhost:4000/api
```

> **Note:** Never commit `.env` or expose `GITHUB_TOKEN` / `MONGODB_URI` to browser code. When `VITE_API_BASE_URL` is omitted, `/playground` runs with the built-in sample dataset and `/app/explorer/$scanId` displays an explicit unavailable-backend notice with sample data fallback.

---

## Running the Application

### Start the Express + MongoDB Backend
```sh
npm run dev:server
```
Backend runs at `http://localhost:4000` (health check: `GET /api/health`).

### Start the React / TanStack Start Frontend
```sh
npm run dev
```
Frontend runs at `http://localhost:3000`.
- Landing page: `http://localhost:3000/`
- Public Interactive Playground: `http://localhost:3000/playground`
- Workspace Dependency Explorer: `http://localhost:3000/app/explorer/scan-001`

### Run Tests & Build
```sh
npx tsc --noEmit
npm test
npm run build
```

---

## Screenshots

### Public Playground — Dependency Matrix & Cycle Highlighting
![XYPHER Playground Dependency Matrix](docs/screenshots/playground-matrix.png)

### Architecture View & File Inspector
![XYPHER Architecture Explorer](docs/screenshots/architecture-explorer.png)

### Live GitHub AST Scan (`AxAbhishek0309/xypher` — 94 Files, 139 Links)
![XYPHER Live MongoDB GitHub Scan](docs/screenshots/live-github-scan.png)

---

## Known Limitations

- **Public GitHub repositories only**: The GitHub integration fetches public repository trees and raw source files; private repositories require implementing user OAuth token exchange on the backend.
- **Large repository cap**: By default `MAX_FILES_PER_SCAN` caps AST parsing at 250 JS/TS files per scan (and GitHub's recursive tree API truncates extremely large trees), displaying an incomplete-tree warning in the UI when triggered.
- **Static import resolution**: Resolves relative (`./`, `../`), index, and `@/` (`src/`) static/dynamic `import` and `require()` string literals; computed dynamic imports (`import(variable)`) and custom `tsconfig` path mappings beyond `@/*` are not resolved.
- **Demo workspace auth**: `/login` and `/register` remain lightweight workspace entry screens rather than full production session auth.

---

## AI Development Experience

> **Note on AI Tooling:** The [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was not available in the local editor marketplace during development, so **Google Antigravity** was used as the AI development assistant across the following five engineering tasks, with each change independently verified via automated tests and live browser checks.

1. **Task 1 — TypeScript AST Import Parser (`server/services/astParserService.js`)**
   - *How AI assisted:* Implemented AST traversal using `typescript` (`ts.createSourceFile`) to extract ES `import`, `export ... from`, dynamic `import()`, and CommonJS `require()` specifiers across `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, and `.cjs` files, resolving relative and `@/` paths while ignoring external npm packages.
   - *Independent verification:* Verified with unit tests in `src/test/server-api.test.ts` and a live GitHub AST scan of `AxAbhishek0309/xypher` (94 files, 139 internal edges).
   - *Outcome:* Accurate multi-syntax dependency extraction persisted to MongoDB.

2. **Task 2 — Iterative Tarjan Cycle Analysis (`src/services/graphModel.js`)**
   - *How AI assisted:* Refactored `findCycles` into an iterative Tarjan strongly connected component (SCC) pass plus iterative BFS shortest-cycle path reconstruction, distinguishing `self-import`, `simple-cycle`, and `strongly-connected-component` results.
   - *Independent verification:* Tested in `src/test/graph-model.test.ts` against the 28-file sample repository (detecting both intentional cycles), self-imports, overlapping multi-cycle SCCs, empty/disconnected graphs, and a 3,000-node stress test.
   - *Outcome:* Deterministic, stack-safe circular dependency detection shared by both frontend and backend.

3. **Task 3 — Dependency Matrix & Codebase Treemap (`src/components/graph/`)**
   - *How AI assisted:* Built `DependencyMatrix.jsx` (sticky row/column headers, hover/selection highlighting, cycle indicators, and cell relationship selection) and `CodebaseTreemap.jsx` (squarified directory treemap with folder drill-down and real dependency-count area metrics).
   - *Independent verification:* Tested mode switching, file selection preservation, matrix cell clicks, and treemap drill-down in `src/test/graph-workspace.test.tsx` and verified visually in the browser across desktop and mobile viewports.
   - *Outcome:* Six synchronized visualization modes operating on one shared graph model.

4. **Task 4 — MongoDB Auth, Sessions & Repository Scoping (`server/routes/api.js`)**
   - *How AI assisted:* Added `User` and `Session` Mongoose models, `scrypt` password hashing (`server/services/authService.js`), `requireAuth` Bearer-token middleware, and user-scoped repository and scan persistence in MongoDB.
   - *Independent verification:* Verified `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, and `401`/`503` handling via Supertest in `src/test/server-api.test.ts`, plus live registration and persistence in local MongoDB (`xypher` database).
   - *Outcome:* Full MERN authentication, session persistence, and per-user scan history.

5. **Task 5 — Error Handling, TLS Certificate Fix & Test Suite (`src/test/`, `package.json`)**
   - *How AI assisted:* Added structured handling for GitHub `404`, `429` rate limits, `503` disconnected DB, truncated trees, and empty repositories; diagnosed and fixed Node macOS TLS certificate verification (`NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem`) and responsive React Flow container sizing.
   - *Independent verification:* Ran `npx tsc --noEmit` (0 errors), `npm test` (6 test files, 24 tests passing), `npm run build`, and live end-to-end browser verification with 0 console errors.
   - *Outcome:* Production-ready build and verified end-to-end MERN workflow.
