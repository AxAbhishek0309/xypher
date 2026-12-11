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

## AI Development Experience (Code0 VS Code Extension)

> **Action required before submission:** Document 3–5 specific development activities where you personally used the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in VS Code, including what Code0 assisted with, what you independently verified, and the final outcome.

1. **Task 1 — TypeScript AST Import Parser (`server/services/astParserService.js`) `[TODO: Document your Code0 session]`**
   - *How Code0 helped:*
   - *Independent verification:*
   - *Outcome:*
2. **Task 2 — Iterative Tarjan Cycle Analysis (`src/services/graphModel.js`) `[TODO: Document your Code0 session]`**
   - *How Code0 helped:*
   - *Independent verification:*
   - *Outcome:*
3. **Task 3 — Dependency Matrix & Codebase Treemap (`src/components/graph/`) `[TODO: Document your Code0 session]`**
   - *How Code0 helped:*
   - *Independent verification:*
   - *Outcome:*
4. **Task 4 — MongoDB Auth, Sessions & Repository Scoping (`server/routes/api.js`) `[TODO: Document your Code0 session]`**
   - *How Code0 helped:*
   - *Independent verification:*
   - *Outcome:*
5. **Task 5 — API Error Handling & Vitest/Supertest Validation (`src/test/`) `[TODO: Document your Code0 session]`**
   - *How Code0 helped:*
   - *Independent verification:*
   - *Outcome:*
