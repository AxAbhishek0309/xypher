## Application architecture
- Keep TanStack Start and typed file-route wrappers; write feature UI and mock adapters in JavaScript/JSX so the requested frontend style fits the managed framework.
- Keep demo/live workspace state in `DemoProvider` (`src/components/repolens/Shared.jsx`) and isolate sample, backend, and graph operations in `src/services` and `server/`.
- Use React Flow with Dagre layout for dependency visualizations; graph state and selection belong to `GraphWorkspace`, not route loaders.
- Express all visual roles in `src/styles.css` semantic tokens and reuse shadcn controls to maintain a consistent interface.
