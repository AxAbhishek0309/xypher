import { findCycles } from '../../src/services/graphModel.js';

export function analyzeDependencyGraph(graph) {
  const cycles = findCycles(graph);
  const affectedFiles = new Set(cycles.flatMap((c) => c.members)).size;
  const penalty = cycles.reduce(
    (sum, c) => sum + (c.severity === 'high' ? 12 : c.severity === 'medium' ? 7 : 4),
    0,
  );
  const health = Math.max(0, Math.min(100, 100 - penalty));

  return {
    cycles,
    affectedFiles,
    stats: {
      files: graph.nodes.length,
      dependencies: graph.edges.length,
      cycles: cycles.length,
      health,
    },
  };
}
