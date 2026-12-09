import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [role, setRole] = useState('user');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const loggedInUser = await login(email, password);
        navigate(loggedInUser.role === 'admin' ? '/projects' : '/my-tasks');
      } else {
        if (password !== passwordConfirmation) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const registeredUser = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          role,
        });
        navigate(registeredUser.role === 'admin' ? '/projects' : '/my-tasks');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const applyAccount = (accountEmail, accountPassword) => {
    setMode('login');
    setEmail(accountEmail);
    setPassword(accountPassword);
    setError('');
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div className="brand-mark">TF</div>
            <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>TaskFlow</span>
          </div>

          <h1 className="auth-aside-title">Keep projects moving and deadlines visible.</h1>
          <p className="auth-aside-copy">
            Organize team deliverables, assign priorities, and handle overdue work with clear role permissions.
          </p>

          <ul className="auth-list">
            <li>
              <span className="auth-check">✓</span>
              <span>Role-based access for Admins and team members</span>
            </li>
            <li>
              <span className="auth-check">✓</span>
              <span>Automatic overdue tracking for past-due tasks</span>
            </li>
            <li>
              <span className="auth-check">✓</span>
              <span>Protected status workflows and admin closure</span>
            </li>
          </ul>
        </div>

        <div className="auth-aside-foot">Task &amp; Project Management System</div>
      </aside>

      <main className="auth-main">
        <div className="auth-panel">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.25rem' }}>
            {mode === 'login' ? 'Sign in to your account' : 'Create an account'}
          </h2>
          <p style={{ margin: '0 0 1.25rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {mode === 'login'
              ? 'Enter your credentials to open your workspace.'
              : 'Register as a team member or admin.'}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="form-control"
                  style={{ paddingRight: '3.6rem' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="password_confirmation">
                    Confirm Password
                  </label>
                  <input
                    id="password_confirmation"
                    name="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    className="form-control"
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder="••••••••"
                    minLength={8}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="role">
                    Account Role
                  </label>
                  <select
                    id="role"
                    name="role"
                    className="form-control"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.25rem' }}
              disabled={submitting}
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="demo-strip">
            <span className="demo-strip-label">Test accounts:</span>
            <div className="demo-strip-btns">
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => applyAccount('admin@taskflow.local', 'Admin@1234')}
              >
                Admin
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => applyAccount('user@taskflow.local', 'User@1234')}
              >
                User
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
