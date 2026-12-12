import { useMemo, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { ArchitectureGraph } from '../graph/ArchitectureGraph';
import { GraphWorkspace } from '../graph/GraphWorkspace';
import { computeEmphasis, findCycles } from '../../services/graphModel';
import { getSampleGraphData } from '../../services/sampleGraphService';

export function GraphPreview() {
  const { graph } = useMemo(() => getSampleGraphData(), []);
  const [selected, setSelected] = useState(null);
  const cycles = useMemo(() => findCycles(graph), [graph]);

  const emphasis = useMemo(
    () =>
      computeEmphasis(graph, {
        selected,
        direction: 'all',
        showCycles: false,
        cycles,
      }),
    [graph, selected, cycles],
  );

  const view = useMemo(
    () => ({
      selected,
      hidden: new Set(),
      emphasis,
      overrides: {},
      minimap: false,
      showSelectionHud: false,
      layoutVersion: 0,
      fitNonce: 0,
      onSelect: (id) => setSelected(id),
      onClear: () => setSelected(null),
      onMove: () => {},
    }),
    [selected, emphasis],
  );

  return (
    <ReactFlowProvider>
      <ArchitectureGraph graph={graph} view={view} layoutDirection="LR" />
    </ReactFlowProvider>
  );
}

export function DependencyExplorer() {
  const { graph, repository } = useMemo(() => getSampleGraphData(), []);
  return <GraphWorkspace graph={graph} repository={repository} initialMode="architecture" />;
}
