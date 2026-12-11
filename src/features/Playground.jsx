import { useMemo } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowUpRight, Database, GitBranch, Layers } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Brand } from '../components/repolens/Shared';
import { GraphWorkspace } from '../components/graph/GraphWorkspace';
import { getSampleGraphData } from '../services/sampleGraphService';

export default function Playground() {
  const { repository, graph } = useMemo(() => getSampleGraphData(), []);

  return (
    <div className="playground-page" data-testid="playground-page">
      <header className="playground-header">
        <div className="playground-header-left">
          <Brand small />
          <span className="playground-divider" aria-hidden="true" />
          <div className="playground-repo-meta">
            <span className="mono font-medium">{repository.name}</span>
            <span className="playground-pill">
              <GitBranch size={11} />
              {repository.branch}
            </span>
            <span className="playground-pill">{repository.language}</span>
          </div>
        </div>

        <div className="playground-header-right">
          <div className="demo-banner-badge" data-testid="sample-data-badge">
            <Database size={12} />
            <span>DEMO REPOSITORY — SAMPLE DATA</span>
          </div>
          <Link to="/" className="text-link hidden sm:inline-flex">
            <ArrowLeft size={12} />
            Home
          </Link>
          <Button asChild size="sm" variant="outline" className="hidden sm:inline-flex">
            <Link to="/app">Open Workspace</Link>
          </Button>
          <Button asChild size="sm" className="dark-button">
            <Link to="/register">
              Connect GitHub
              <ArrowUpRight size={13} />
            </Link>
          </Button>
        </div>
      </header>

      <main className="playground-main">
        <div className="playground-intro">
          <div>
            <div className="playground-eyebrow">
              <Layers size={12} />
              <span>PUBLIC INTERACTIVE PLAYGROUND · NO SIGN-IN REQUIRED</span>
            </div>
            <h1>Explore XYPHER dependency intelligence</h1>
            <p className="muted text-xs mt-1">
              Inspecting built-in sample JavaScript codebase ({graph.nodes.length} files,{' '}
              {graph.edges.length} import dependencies). This is static sample data, not a live
              GitHub scan.
            </p>
          </div>
          <div className="playground-stats-chips">
            <span>
              <strong>{graph.nodes.length}</strong> files
            </span>
            <span>
              <strong>{graph.edges.length}</strong> imports
            </span>
          </div>
        </div>

        <GraphWorkspace graph={graph} repository={repository} initialMode="architecture" />
      </main>
    </div>
  );
}
