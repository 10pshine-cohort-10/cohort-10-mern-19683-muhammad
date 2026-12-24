import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function AuthPage() {
  const { user, authenticate } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/notes" replace />;

  const isSignup = mode === 'signup';
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authenticate(mode, form);
      navigate('/notes');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <Link to="/" className="brand">Foolscap</Link>
      <p className="eyebrow">{isSignup ? 'Open a new ledger' : 'Return to your ledger'}</p>
      <h1 className="auth-title">{isSignup ? 'Create your notebook' : 'Welcome back'}</h1>
      <form onSubmit={submit} className="paper form">
        {isSignup && (
          <label>
            Name
            <input value={form.name} onChange={set('name')} autoComplete="name" required />
          </label>
        )}
        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={set('password')}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={isSignup ? 6 : undefined}
            required
          />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{isSignup ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }}>
        {isSignup ? 'Already have an account? Log in' : 'New here? Create an account'}
      </button>
    </main>
  );
}
