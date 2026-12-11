import { sampleGraph, sampleRepository } from '../data/sampleRepo';

/**
 * Sample graph service for the public /playground and explicit demo fallback.
 * Never presents sample data as a live GitHub scan.
 */
export function getSampleGraphData() {
  return {
    repository: { ...sampleRepository },
    graph: structuredClone(sampleGraph),
    isSample: true,
    truncated: false,
    warnings: [],
  };
}
