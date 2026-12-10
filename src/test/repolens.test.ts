import { describe, expect, it } from 'vitest';
import { validateRepositoryUrl } from '../services/repositoryService';
import { compareScans } from '../services/scanService';
import { connectedIds, layoutGraph } from '../services/graphService';
import { graphNodes, graphEdges } from '../data/mock';
describe('RepoLens demo logic', () => {
 it('accepts GitHub owner/repository URLs and rejects other hosts and incomplete URLs', () => {
  expect(validateRepositoryUrl('https://github.com/acme/repolens-web')).toBe(true);
  expect(validateRepositoryUrl('https://example.com/acme/repolens-web')).toBe(false);
  expect(validateRepositoryUrl('https://github.com/acme')).toBe(false);
 });
 it('compares file, dependency and cycle totals between two scans', () => {
  expect(compareScans({files:241,dependencies:662,cycles:4},{files:248,dependencies:684,cycles:3})).toEqual({files:7,dependencies:22,cycles:-1});
 });
 it('filters incoming and outgoing graph connections separately', () => {
  const edges=[{source:'main',target:'app'},{source:'app',target:'router'}];
  expect([...connectedIds('app',edges,'incoming')]).toEqual(['app','main']);
  expect([...connectedIds('app',edges,'outgoing')]).toEqual(['app','router']);
 });
 it('lays out at least 20 interconnected nodes with finite positions', () => {
  const nodes=layoutGraph(graphNodes,graphEdges);
  expect(nodes).toHaveLength(20);
  expect(nodes.every((n: { position: { x: number; y: number } })=>Number.isFinite(n.position.x)&&Number.isFinite(n.position.y))).toBe(true);
  expect(new Set(graphEdges.flatMap(e=>[e.source,e.target])).size).toBe(20);
 });
});
