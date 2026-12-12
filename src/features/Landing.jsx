import { useRef } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Github,
  ArrowUpRight,
  ArrowRight,
  Network,
  CircleAlert,
  GitBranch,
  Layers,
  ShieldCheck,
  Box,
  FileCode2,
} from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Brand } from '../components/repolens/Shared';
import { GraphPreview } from '../components/repolens/Graph';

export default function Landing() {
  const heroRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const copyY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -28]);
  const copyOpacity = useTransform(
    scrollYProgress,
    [0, 0.8],
    prefersReducedMotion ? [1, 1] : [1, 0.45],
  );
  const windowY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -18]);
  const windowScale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReducedMotion ? [1, 1, 1] : [0.99, 1, 0.985],
  );

  return (
    <>
      <header className="landing-nav">
        <Brand />
        <nav className="nav-links">
          <a href="#product">Product</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <Link to="/playground">Playground</Link>
          <a href="#documentation">
            Documentation
            <ArrowUpRight size={11} className="inline ml-1" />
          </a>
        </nav>
        <div className="nav-actions">
          <Link to="/login" className="text-xs">
            Sign in
          </Link>
          <Button asChild size="sm" className="dark-button">
            <Link to="/playground">
              Explore Demo
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </header>

      <main className="landing-main">
        <section className="hero" id="product" ref={heroRef}>
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ y: copyY, opacity: copyOpacity }}
          >
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              XYPHER · CODEBASE INTELLIGENCE PLATFORM
            </div>
            <h1>
              Your codebase,
              <br />
              without the <span>blind spots.</span>
            </h1>
            <p className="hero-description">
              Connect your GitHub repository. Discover its architecture,
              <br className="hidden sm:block" /> trace dependencies, and uncover hidden complexity.
            </p>
            <div className="hero-actions">
              <Button asChild size="lg" data-testid="landing-playground-cta">
                <Link to="/playground">
                  Explore Interactive Demo
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/register">
                  <Github />
                  Connect GitHub
                  <ArrowUpRight />
                </Link>
              </Button>
            </div>
            <p className="hero-note">
              <ShieldCheck size={12} />
              No sign-in required for the interactive playground. Your code stays yours.
            </p>
          </motion.div>

          <motion.div
            className="hero-graph"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
            style={{ y: windowY, scale: windowScale }}
          >
            <div className="graph-preview-bar">
              <div className="preview-bar-left">
                <div className="window-dots" aria-hidden="true">
                  <i className="dot-close" />
                  <i className="dot-min" />
                  <i className="dot-max" />
                </div>
                <div className="preview-repo-pill">
                  <Github size={13} />
                  <strong>acme / storefront-web</strong>
                  <span className="mono muted">main</span>
                </div>
              </div>
              <div className="preview-bar-right">
                <span className="mono muted hidden sm:inline">28 files · 41 links</span>
                <span className="status">Sample data</span>
                <Link
                  to="/playground"
                  aria-label="Open interactive playground"
                  className="preview-open-link"
                >
                  Open playground
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
            <GraphPreview />
          </motion.div>
        </section>

        <div className="landing-body">
        <motion.div
          className="sample-stats"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <div>
            <strong>
              28<span className="text-success"> files</span>
            </strong>
            <span>Sample JavaScript modules</span>
          </div>
          <div>
            <strong>41</strong>
            <span>Mapped import links</span>
          </div>
          <div>
            <strong>2</strong>
            <span>Circular dependency chains</span>
          </div>
        </motion.div>
        <p className="sample-label">SAMPLE REPOSITORY METRICS · INTERACTIVE PLAYGROUND</p>

        <section className="public-section" id="features">
          <div className="eyebrow muted">LESS GUESSWORK. MORE CLARITY.</div>
          <h2>
            See the bigger picture.
            <br />
            And every little connection.
          </h2>
          <p>Six synchronized dependency views backed by one shared graph model.</p>
          <motion.div
            className="feature-grid"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <article className="feature-item">
              <Network className="feature-icon" />
              <h3>Six visualization modes.</h3>
              <p>
                Switch seamlessly between Architecture, Network, Radial, Module, Dependency Matrix,
                and Codebase Treemap without losing your selected file.
              </p>
              <div className="feature-visual">
                <span className="mini-file">App.jsx</span>
                <ArrowRight size={14} />
                <span className="mini-file">Router.jsx</span>
                <ArrowRight size={14} />
                <span className="mini-file">Dashboard.jsx</span>
              </div>
            </article>
            <article className="feature-item">
              <CircleAlert className="feature-icon" />
              <h3>Break the cycle.</h3>
              <p>
                Detect circular dependencies and strongly connected components automatically. Focus
                and inspect the exact chain.
              </p>
              <div className="feature-visual">
                <span className="mini-file cycle">authService.js</span>
                <GitBranch size={17} className="text-destructive" />
                <span className="mini-file cycle">useAuth.js</span>
                <span className="status critical">Cycle detected</span>
              </div>
            </article>
            <article className="feature-item">
              <Box className="feature-icon" />
              <h3>Know your key players.</h3>
              <p>
                Discover which modules your codebase depends on most with the dependency matrix and
                file inspector.
              </p>
              <div className="feature-visual">
                <span className="mini-file">services/api.js</span>
                <span className="status">Incoming & outgoing trace</span>
              </div>
            </article>
            <article className="feature-item">
              <Layers className="feature-icon" />
              <h3>Directory hierarchy & structure.</h3>
              <p>
                Expand folder groups in Module View or drill down through directories in the
                Codebase Treemap.
              </p>
              <div className="feature-visual">
                <span className="mini-file">src/components</span>
                <ArrowRight size={14} />
                <span className="mini-file">src/services</span>
                <span className="status">Drill-down ready</span>
              </div>
            </article>
          </motion.div>
        </section>

        <section className="public-section border-t border-border" id="how-it-works">
          <div className="eyebrow muted">FROM REPOSITORY TO REVELATION</div>
          <h2>Clarity is four steps away.</h2>
          <div className="steps">
            {[
              [
                'Explore the playground',
                'Try all six interactive graph visualizations immediately with no sign-in required.',
              ],
              [
                'Connect your backend',
                'Point XYPHER to your Express/MongoDB API to parse real GitHub repositories.',
              ],
              [
                'Inspect every module',
                'Search, filter by category, focus neighborhoods, and inspect incoming or outgoing imports.',
              ],
              [
                'Eliminate circular imports',
                'Pinpoint strongly connected components and trace exact dependency chains.',
              ],
            ].map(([title, copy], i) => (
              <div key={title}>
                <div className="step-number">
                  0{i + 1}
                  <ArrowUpRight size={16} className="float-right" />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="public-section doc-section" id="documentation">
          <div className="section-title">
            <div>
              <div className="eyebrow muted">DEVELOPER NOTES</div>
              <h2>A map. Not another mystery.</h2>
            </div>
            <FileCode2 size={35} />
          </div>
          <p>
            XYPHER maps internal imports between source files. Select any file to inspect its
            incoming and outgoing dependencies, explore circular import chains, or inspect the
            adjacency matrix and treemap. The public playground uses a sample 28-file JavaScript
            codebase; live repository scans connect through the Express backend via{' '}
            <code className="mono">VITE_API_BASE_URL</code>.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Button asChild>
              <Link to="/playground">
                Explore Interactive Demo
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/app/explorer/$scanId" params={{ scanId: 'scan-001' }}>
                Open workspace explorer
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </section>
        </div>

        <section className="bottom-cta">
          <h2>Great code starts with a clear picture.</h2>
          <Button asChild size="lg">
            <Link to="/playground">
              Explore Interactive Demo
              <ArrowUpRight />
            </Link>
          </Button>
          <p className="mt-4 text-xs opacity-60">
            Understand your codebase. See how everything connects.
          </p>
        </section>
      </main>

      <footer className="public-footer">
        <Brand small />
        <span>© 2026 XYPHER. Built for the bigger picture.</span>
        <Link to="/playground">
          Interactive Playground
          <ArrowUpRight size={12} className="inline ml-1" />
        </Link>
      </footer>
    </>
  );
}
