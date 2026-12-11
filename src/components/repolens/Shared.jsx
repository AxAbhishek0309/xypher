import { useState, useEffect, createContext, useContext } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import {
  Network,
  LayoutDashboard,
  FolderGit2,
  History,
  Settings,
  Search,
  Bell,
  ChevronRight,
  ChevronDown,
  Plus,
  Github,
  PanelLeftClose,
  ArrowUpRight,
  CircleHelp,
  Check,
  LogOut,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { repositories as initialRepositories, scans as initialScans } from '../../data/mock';
import { connectRepository } from '../../services/repositoryService';
import { runScan } from '../../services/scanService';
import {
  connectBackendRepository,
  fetchBackendRepositories,
  fetchCurrentUser,
  fetchRepositoryScans,
  isBackendConfigured,
  loginUser,
  logoutUser,
  registerUser,
  triggerRepositoryScan,
} from '../../services/backendGraphService';
import { toast } from 'sonner';

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const backendMode = isBackendConfigured();
  const [repositories, setRepositories] = useState(backendMode ? [] : initialRepositories);
  const [scans, setScans] = useState(backendMode ? [] : initialScans);
  const [authStatus, setAuthStatus] = useState(backendMode ? 'checking' : 'authenticated');
  const [profile, setProfile] = useState({ name: 'Alex Morgan', email: 'alex@acme.dev' });
  const [connectOpen, setConnectOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Restore MongoDB-backed user session on mount when backendMode is active
  useEffect(() => {
    if (!backendMode) return;
    const controller = new AbortController();
    fetchCurrentUser({ signal: controller.signal })
      .then((user) => {
        if (controller.signal.aborted) return;
        if (user) {
          setProfile({ name: user.name, email: user.email });
          setAuthStatus('authenticated');
        } else {
          setAuthStatus('unauthenticated');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setAuthStatus('unauthenticated');
      });
    return () => controller.abort();
  }, [backendMode]);

  // Fetch user-scoped repositories & scans from MongoDB once authenticated
  useEffect(() => {
    if (!backendMode || authStatus !== 'authenticated') return;
    const controller = new AbortController();
    Promise.all([
      fetchBackendRepositories({ signal: controller.signal }),
      fetchRepositoryScans(undefined, { signal: controller.signal }),
    ])
      .then(([repoList, scanList]) => {
        if (controller.signal.aborted) return;
        setRepositories(repoList);
        setScans(scanList);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [backendMode, authStatus]);

  async function login(credentials) {
    const data = await loginUser(credentials);
    if (data?.user) setProfile({ name: data.user.name, email: data.user.email });
    setAuthStatus('authenticated');
    return data;
  }

  async function register(details) {
    const data = await registerUser(details);
    if (data?.user) setProfile({ name: data.user.name, email: data.user.email });
    setAuthStatus('authenticated');
    return data;
  }

  async function logout() {
    await logoutUser();
    if (backendMode) {
      setRepositories([]);
      setScans([]);
      setAuthStatus('unauthenticated');
    }
  }

  async function connect(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (backendMode) {
        const repo = await connectBackendRepository(url);
        setRepositories((previous) => [repo, ...previous.filter((r) => r.id !== repo.id)]);
        toast.success('Repository connected — running GitHub AST scan…');
        try {
          const scanResult = await triggerRepositoryScan(repo);
          if (scanResult?.scan) setScans((previous) => [scanResult.scan, ...previous]);
          if (scanResult?.repository) {
            setRepositories((previous) => [
              scanResult.repository,
              ...previous.filter((r) => r.id !== scanResult.repository.id),
            ]);
          }
          toast.success(`Scan complete: ${scanResult?.scan?.files ?? 0} files analyzed`);
        } catch (scanErr) {
          toast.error(scanErr?.message || 'Repository saved, but initial scan failed.');
        }
        setConnectOpen(false);
        setUrl('');
        return;
      }
      const repo = await connectRepository(url);
      if (repositories.some((r) => r.name === repo.name && r.owner === repo.owner)) {
        setError('This repository is already connected.');
        return;
      }
      setRepositories((previous) => [repo, ...previous]);
      setConnectOpen(false);
      setUrl('');
      toast.success('Repository added to the demo workspace');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function scan(repository) {
    if (backendMode) {
      const result = await triggerRepositoryScan(repository);
      if (result?.scan) setScans((previous) => [result.scan, ...previous]);
      if (result?.repository) {
        setRepositories((previous) =>
          previous.map((r) => (r.id === result.repository.id ? result.repository : r)),
        );
      }
      toast.success('Repository scan completed and saved to MongoDB');
      return result;
    }
    const result = await runScan(repository);
    setScans((previous) => [result, ...previous]);
    setRepositories((previous) =>
      previous.map((r) => (r.id === repository.id ? { ...r, scan: 'Just now' } : r)),
    );
    toast.success('Demo scan complete — sample analysis is ready');
    return result;
  }

  return (
    <DemoContext.Provider
      value={{
        repositories,
        scans,
        backendMode,
        authStatus,
        profile,
        setProfile,
        login,
        register,
        logout,
        openConnect: () => {
          setError('');
          setConnectOpen(true);
        },
        scan,
      }}
    >
      {children}
      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent>
          <DialogTitle>Connect a repository</DialogTitle>
          <DialogDescription>
            {backendMode
              ? 'Add a public GitHub repository to analyze via the Express backend.'
              : 'Add a GitHub repository to your demo workspace.'}
          </DialogDescription>
          <form onSubmit={connect}>
            <div className="form-field">
              <label htmlFor="repository-url">GitHub repository URL</label>
              <input
                id="repository-url"
                placeholder="https://github.com/acme/my-project"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
            {error && (
              <p role="alert" className="form-error mb-4">
                {error}
              </p>
            )}
            <div className="demo-note mb-5">
              <Github size={14} className="inline mr-2" />
              {backendMode
                ? 'Public GitHub repositories are parsed on the Express server and persisted in MongoDB.'
                : 'This is a demo. No GitHub access is requested, and no source code is downloaded.'}
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Connecting…' : 'Connect repository'}
              <ArrowUpRight />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DemoContext.Provider>
  );
}

export const useDemo = () => useContext(DemoContext);

export function Brand({ small = false }) {
  return (
    <Link to="/" className={`brand ${small ? 'text-lg' : ''}`}>
      <div className="brand-icon">
        <Network strokeWidth={1.8} />
      </div>
      <span>
        XYPHER<span className="text-muted-foreground font-normal">.</span>
      </span>
    </Link>
  );
}

export function ConnectButton() {
  const { openConnect } = useDemo();
  return (
    <Button onClick={openConnect}>
      <Plus />
      Connect repository
    </Button>
  );
}

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'XY';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function WorkspaceShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const { repositories, scans, profile, backendMode, authStatus, logout } = useDemo();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (backendMode && authStatus === 'unauthenticated') {
      navigate({ to: '/login' });
    }
  }, [backendMode, authStatus, navigate]);

  if (backendMode && authStatus === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="muted text-xs">Restoring XYPHER session…</p>
      </div>
    );
  }

  if (backendMode && authStatus === 'unauthenticated') {
    return null;
  }

  const defaultScanId = scans[0]?.id || 'scan-001';
  const nav = [
    { to: '/app', label: 'Overview', icon: LayoutDashboard },
    { to: '/app/repositories', label: 'Repositories', icon: FolderGit2, count: repositories.length },
    {
      to: '/app/explorer/$scanId',
      params: { scanId: defaultScanId },
      label: 'Dependency Explorer',
      icon: Network,
    },
    { to: '/app/scans', label: 'Scan History', icon: History },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ];
  const current = nav.find((n) =>
    n.to === '/app' ? location.pathname === '/app' : location.pathname.startsWith(n.to.split('/$')[0]),
  );
  const initials = initialsOf(profile?.name);

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar">
        <Brand />
        <p className="workspace-label">WORKSPACE</p>
        <nav>
          {nav.map(({ icon: Icon, ...n }) => (
            <Link
              key={n.label}
              activeOptions={{ exact: true }}
              to={n.to}
              {...(n.params ? { params: n.params } : {})}
              className={current?.label === n.label ? 'active' : ''}
              title={n.label}
            >
              <Icon size={17} />
              <span>{n.label}</span>
              {n.count > 0 && <span className="nav-badge">{n.count}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-panel">
            <div className="eyebrow flex items-center gap-2">
              <span className="eyebrow-dot" />
              {backendMode ? 'LIVE WORKSPACE' : 'DEMO WORKSPACE'}
            </div>
            <p>
              {backendMode
                ? 'Connected to Express API & MongoDB persistence.'
                : 'Sample workspace. Set VITE_API_BASE_URL for live scans.'}
            </p>
            <Link to="/playground" className="text-link">
              Public playground
              <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="flex justify-between px-2 mb-3">
            <Button
              variant="ghost"
              size="icon"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Help"
              aria-label="Help"
              onClick={() =>
                toast.info(
                  'Need a hand? Explore the interactive playground or connect a GitHub repository.',
                )
              }
            >
              <CircleHelp />
            </Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="profile-button">
                <span className="avatar">{initials}</span>
                <span className="profile-info">
                  <strong>{profile.name}</strong>
                  <span>{profile.email}</span>
                </span>
                <ChevronDown size={12} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem asChild>
                <Link to="/app/settings">Account settings</Link>
              </DropdownMenuItem>
              {backendMode ? (
                <DropdownMenuItem
                  onClick={async () => {
                    await logout();
                    toast.success('Signed out');
                    navigate({ to: '/login' });
                  }}
                >
                  <LogOut size={13} className="mr-2" />
                  Sign out
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild>
                  <Link to="/">Leave demo</Link>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <main className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={12} />
            <span>{current?.label || 'Repository details'}</span>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Search size={13} />
              <input
                aria-label="Global repository search"
                placeholder="Search repositories…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <kbd>⌘ K</kbd>
              {search && (
                <div className="absolute top-full left-0 w-full z-40 bg-background border border-border mt-2 rounded-md p-2">
                  {repositories
                    .filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
                    .map((r) => (
                      <Link
                        className="block p-2 text-foreground"
                        key={r.id}
                        to="/app/repositories/$id"
                        params={{ id: r.id }}
                        onClick={() => setSearch('')}
                      >
                        {r.name}
                      </Link>
                    ))}
                  {!repositories.some((r) =>
                    r.name.toLowerCase().includes(search.toLowerCase()),
                  ) && <p className="p-2">No repositories found</p>}
                </div>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifications">
                  <Bell size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72 p-4">
                <p className="font-medium mb-3">You’re all caught up</p>
                <p className="text-xs text-muted-foreground flex gap-2">
                  <Check size={14} />
                  {scans.length
                    ? `Latest scan: ${scans[0].repo} (${scans[0].files} files).`
                    : 'Connect a repository to run your first scan.'}
                </p>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link to="/app/settings" aria-label="Account settings" className="avatar">
              {initials}
            </Link>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}

/** @param {{title: string, subtitle?: string, children?: import("react").ReactNode, eyebrow?: string}} props */
export function PageHeader({ title, subtitle = '', children = null, eyebrow = '' }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="page-heading-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Status({ cycles = 0 }) {
  return (
    <span className={`status ${cycles ? 'warning' : ''}`}>
      {cycles ? `${cycles} cycles` : 'Healthy'}
    </span>
  );
}
