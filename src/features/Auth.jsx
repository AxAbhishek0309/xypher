import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Github, ArrowUpRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Brand, useDemo } from '../components/repolens/Shared';
import { toast } from 'sonner';

export default function Auth({ register = false }) {
  const demo = useDemo();
  const backendMode = Boolean(demo?.backendMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function enter(e) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (backendMode && demo) {
        if (register) {
          await demo.register({ name, email, password });
          toast.success('Account created and session saved');
        } else {
          await demo.login({ email, password });
          toast.success('Signed in to XYPHER');
        }
      } else {
        toast.success('Welcome to the XYPHER demo workspace');
      }
      navigate({ to: '/app' });
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <Brand />
      <div className="auth-form">
        <div className="eyebrow muted">A CLEARER VIEW STARTS HERE</div>
        <h1>{register ? 'Meet your codebase.' : 'Welcome back.'}</h1>
        <p>
          {register
            ? 'Create your workspace and see how everything connects.'
            : 'Your repositories. Your architecture. Your next great idea.'}
        </p>
        {!backendMode && (
          <>
            <Button
              className="w-full dark-button h-11"
              onClick={() => {
                toast.info('Backend is not configured. Opening the sample workspace.');
                navigate({ to: '/app' });
              }}
            >
              <Github />
              {register ? 'Continue with GitHub' : 'Sign in with GitHub'}
              <ArrowUpRight />
            </Button>
            <div className="auth-divider">or explore with email</div>
          </>
        )}
        <form onSubmit={enter}>
          {register && (
            <div className="form-field">
              <label htmlFor="full-name">Full name</label>
              <input
                id="full-name"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          )}
          <div className="form-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="At least 8 characters"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </div>
          {error && (
            <p role="alert" className="form-error mt-2">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full h-11 mt-3" disabled={busy}>
            {busy
              ? register
                ? 'Creating account…'
                : 'Signing in…'
              : backendMode
                ? register
                  ? 'Create account'
                  : 'Sign in'
                : register
                  ? 'Create demo workspace'
                  : 'Enter demo workspace'}
            <ArrowUpRight />
          </Button>
        </form>
        <div className="auth-footer">
          {register ? 'Already have an account?' : 'New to XYPHER?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Get started'}
          </Link>
        </div>
        <p className="demo-note mt-7 text-center">
          {backendMode
            ? 'Sessions are persisted securely in MongoDB. After signing in, connect any public GitHub repository URL to scan.'
            : 'Demo access only. Set VITE_API_BASE_URL and MONGODB_URI in .env to enable MongoDB user sessions.'}
        </p>
      </div>
      <p className="muted text-[11px]">© 2026 XYPHER · Understand your codebase.</p>
    </div>
  );
}
