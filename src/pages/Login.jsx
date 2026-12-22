import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const field = 'mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    try {
      const result = await login(fields.get('username').trim(), fields.get('password'));
      if (result.success) {
        navigate(result.redirect, { replace: true });
      } else {
        setError(result.message);
      }
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="dk-login flex min-h-screen items-center justify-center px-4 py-8 font-sans">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-indigo-100/50 sm:p-10">
        <div className="flex items-center justify-center gap-3 font-bold tracking-wide text-slate-900">
          <img src="/logo-clean.png" alt="" className="h-12 w-12 object-contain" />
          DRINQKART
        </div>
        <h1 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <form onSubmit={handleLogin} className="mt-8 space-y-5 text-sm font-semibold text-slate-700">
          <label className="block">
            Username
            <input className={field} type="text" name="username" autoComplete="username" placeholder="Enter your username" required />
          </label>
          <label className="block">
            Password
            <input className={field} type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="w-full bg-[#4353FF] py-3 text-base font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
