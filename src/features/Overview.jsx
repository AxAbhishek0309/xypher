import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  FolderGit2,
  FileCode2,
  GitBranch,
  CircleAlert,
  ArrowUpRight,
  ArrowRight,
  TrendingUp,
  Github,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useDemo, PageHeader, ConnectButton, Status } from '../components/repolens/Shared';
import { activity as mockActivity } from '../data/mock';

export function Metrics({ repository }) {
  const { repositories, backendMode } = useDemo();
  const totals = repository
    ? [repository.files, repository.dependencies, repository.cycles, repository.health]
    : [
        repositories.length,
        repositories.reduce((a, r) => a + (r.files || 0), 0),
        repositories.reduce((a, r) => a + (r.dependencies || 0), 0),
        repositories.reduce((a, r) => a + (r.cycles || 0), 0),
      ];
  const labels = repository
    ? ['Files analyzed', 'Internal dependencies', 'Circular dependencies', 'Architecture health']
    : ['Connected repositories', 'Files analyzed', 'Internal dependencies', 'Circular dependencies'];
  const icons = repository
    ? [FileCode2, GitBranch, CircleAlert, TrendingUp]
    : [FolderGit2, FileCode2, GitBranch, CircleAlert];

  return (
    <div className="metrics-grid">
      {labels.map((label, i) => {
        const Icon = icons[i];
        return (
          <div className="metric-card" key={label}>
            <div className="metric-label">
              {label}
              <Icon size={15} />
            </div>
            <strong className={i === (repository ? 2 : 3) && totals[i] ? 'text-warning' : ''}>
              {(totals[i] ?? 0).toLocaleString()}
              {repository && i === 3 ? '%' : ''}
            </strong>
            <div className="metric-context">
              {i === (repository ? 2 : 3) ? (
                <>
                  <CircleAlert size={11} />
                  Across {repository ? 'this repository' : `${repositories.length} repositories`}
                </>
              ) : (
                <>
                  <TrendingUp size={11} />
                  {backendMode
                    ? 'Persisted in MongoDB'
                    : ['Sample workspace', 'Sample files', 'Sample edges'][i] || 'Healthy structure'}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScanTable({ scans, selection, onSelect }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {selection && <th />}
            <th>Repository</th>
            <th>Commit</th>
            <th>Files</th>
            <th>Dependencies</th>
            <th>Cycles</th>
            <th>Duration</th>
            <th>Status</th>
            <th>Scanned</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((scan) => (
            <tr key={scan.id}>
              {selection && (
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${scan.id}`}
                    checked={selection.includes(scan.id)}
                    onChange={() => onSelect(scan.id)}
                  />
                </td>
              )}
              <td>
                <Link to="/app/explorer/$scanId" params={{ scanId: scan.id }} className="font-medium">
                  {scan.repo}
                </Link>
              </td>
              <td className="mono muted">{scan.commit}</td>
              <td>{scan.files}</td>
              <td>{scan.dependencies}</td>
              <td className={scan.cycles ? 'text-warning' : 'text-muted-foreground'}>
                {scan.cycles}
              </td>
              <td className="muted">{scan.duration}</td>
              <td>
                <span className="status">{scan.status}</span>
              </td>
              <td className="muted whitespace-nowrap">{scan.time}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Overview() {
  const { repositories, scans, backendMode } = useDemo();
  const [period, setPeriod] = useState('Last 7 days');

  const latestScanId = scans[0]?.id || 'scan-001';
  const totalCycles = repositories.reduce((sum, r) => sum + (r.cycles || 0), 0);
  const avgHealth = repositories.length
    ? Math.round(repositories.reduce((sum, r) => sum + (r.health ?? 100), 0) / repositories.length)
    : 100;

  const chartData = backendMode
    ? [...scans]
        .slice(0, period === 'Latest scan' ? 2 : 7)
        .reverse()
        .map((s) => ({
          day: s.repo,
          files: s.files ?? 0,
          dependencies: s.dependencies ?? 0,
        }))
    : period === 'Latest scan'
      ? mockActivity.slice(-2)
      : mockActivity;

  return (
    <div className="content">
      <PageHeader
        eyebrow={backendMode ? 'LIVE MONGODB WORKSPACE' : 'DEMO WORKSPACE'}
        title="Good morning. Here’s your codebase."
        subtitle="Your repository intelligence at a glance."
      >
        <ConnectButton />
      </PageHeader>
      <Metrics />
      <div className="overview-grid">
        <div>
          <section className="panel">
            <div className="section-title">
              <h2>Dependency activity</h2>
              <select
                aria-label="Activity period"
                className="text-xs py-1 px-2"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option>Last 7 days</option>
                <option>Latest scan</option>
              </select>
            </div>
            <div className="chart-legend mb-5">
              <span>
                <i className="legend-dot" />
                Internal dependencies
              </span>
              <span>
                <i className="legend-dot files" />
                Files analyzed
              </span>
            </div>
            <div className="h-52">
              {chartData.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fill: 'var(--muted-foreground)' }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 9, fill: 'var(--muted-foreground)' }}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--background)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        fontSize: 11,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="dependencies"
                      stroke="var(--primary)"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="files"
                      stroke="var(--foreground)"
                      strokeWidth={1.5}
                      dot={false}
                      strokeDasharray="4 4"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state border-0 py-10">
                  <p className="text-xs">Connect and scan a GitHub repository to chart scan history.</p>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="section-title">
              <h2>Recent repositories</h2>
              <Link className="text-link" to="/app/repositories">
                View all
                <ArrowUpRight size={12} />
              </Link>
            </div>
            {repositories.length ? (
              repositories.slice(0, 3).map((r) => (
                <Link
                  className="repo-row"
                  key={r.id}
                  to="/app/repositories/$id"
                  params={{ id: r.id }}
                >
                  <div className="repo-symbol">
                    <FolderGit2 size={18} />
                  </div>
                  <div className="repo-row-info">
                    <strong>{r.name}</strong>
                    <p>
                      {r.owner} <span className="mx-1">/</span> {r.language}{' '}
                      <span className="mx-1">·</span> {r.files} files
                    </p>
                  </div>
                  <Status cycles={r.cycles} />
                  <span className="muted text-[10px] hidden lg:block">{r.scan}</span>
                  <ChevronIcon />
                </Link>
              ))
            ) : (
              <p className="muted text-xs py-4">
                No repositories connected yet. Click &ldquo;Connect repository&rdquo; to scan a
                GitHub repo.
              </p>
            )}
          </section>
        </div>

        <div>
          <section className="panel">
            <div className="section-title">
              <h2>Architecture health</h2>
              <CircleAlert size={14} className="muted" />
            </div>
            <div className="health-display">
              <div className="health-ring">
                <div>
                  <strong>
                    {avgHealth}
                    <span className="inline text-sm">%</span>
                  </strong>
                  <span>HEALTH SCORE</span>
                </div>
              </div>
              <div className="health-copy">
                <strong>{totalCycles ? 'Needs attention.' : 'Looking good.'}</strong>
                <p>
                  {totalCycles
                    ? `${totalCycles} circular ${totalCycles === 1 ? 'dependency' : 'dependencies'} across connected repos.`
                    : 'No circular dependencies detected.'}
                </p>
              </div>
            </div>
            <Link
              className="health-warning"
              to="/app/explorer/$scanId"
              params={{ scanId: latestScanId }}
            >
              <CircleAlert size={14} />
              <span>
                {totalCycles
                  ? `${totalCycles} circular dependencies detected`
                  : 'Open dependency explorer'}
              </span>
              <ArrowUpRight size={13} className="ml-auto" />
            </Link>
          </section>

          <div className="demo-note">
            <div className="flex items-center gap-2 text-foreground font-medium mb-2">
              <Github size={14} />
              {backendMode ? 'Live GitHub + MongoDB mode' : 'Demo workspace mode'}
            </div>
            {backendMode
              ? 'Connected to Express REST API and MongoDB persistence. Connect any public GitHub URL to analyze its AST imports.'
              : 'Showing sample repository metrics. Add VITE_API_BASE_URL and MONGODB_URI in .env to run live GitHub scans.'}
          </div>
        </div>
      </div>

      <section className="panel">
        <div className="section-title">
          <h2>Recent scans</h2>
          <Link className="text-link" to="/app/scans">
            View scan history
            <ArrowUpRight size={12} />
          </Link>
        </div>
        {scans.length ? (
          <ScanTable scans={scans.slice(0, 3)} />
        ) : (
          <p className="muted text-xs py-4">No scans recorded yet.</p>
        )}
      </section>
    </div>
  );
}

function ChevronIcon() {
  return <ArrowRight size={13} className="muted" />;
}
