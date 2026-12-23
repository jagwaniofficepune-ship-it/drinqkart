import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const rememberedKey = 'drinqkart.rememberedIdentifier';
const field = 'flex h-11 items-center gap-2.5 rounded-lg border border-[#e4dccb] bg-[#fcfaf6] px-3 text-neutral-500 focus-within:border-[#cba749] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#cba749]/20';
const input = 'min-w-0 flex-1 bg-transparent text-[13px] text-neutral-900 outline-none placeholder:text-neutral-500';
const label = 'mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.09em]';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [visible, setVisible] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [savedId] = useState(() => {
    try { return localStorage.getItem(rememberedKey) || ''; }
    catch { return ''; }
  });

  async function handleLogin(event) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    try {
      const result = await login(fields.get('username').trim(), fields.get('password'));
      if (result.success) {
        try {
          if (fields.has('remember')) localStorage.setItem(rememberedKey, fields.get('username').trim());
          else localStorage.removeItem(rememberedKey);
        } catch { /* Storage may be disabled. Sign-in can still proceed. */ }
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
    <div className="dk-login relative grid min-h-dvh grid-cols-1 items-center justify-items-center px-5 pt-24 pb-10 text-neutral-950 md:grid-cols-2 md:py-24">
      <Link to="/" className="absolute top-6 left-[2.5%] ml-3 flex items-center gap-2 text-[#650e20] md:ml-0">
        <img src="/drinqkart.svg" alt="" className="size-[34px] md:size-[46px]" />
        <span className="font-['Times_New_Roman',serif] text-lg font-extrabold tracking-tight leading-none">Drinq<span className="text-[#e2b655]">Kart</span></span>
      </Link>

      <div className="absolute bottom-[4%] left-[2.5%] hidden md:block">
        <p className="font-serif text-[clamp(38px,2.9vw,56px)] leading-[1.06] font-bold">
          The ultimate<br />destination for <em className="text-[#a87b23]">fine<br />spirits.</em>
        </p>
        <p className="mt-5 max-w-[32ch] text-[13px] leading-relaxed text-neutral-800">
          Sign in to your workspace to manage daily store operations and stay connected with the DRINQKART team.
        </p>
      </div>

      <section aria-labelledby="login-title" className="w-full max-w-[356px] rounded-[22px] bg-white/97 p-6 shadow-2xl sm:p-8 md:col-start-2 md:[zoom:0.84] 2xl:[zoom:1]">
        <Link to="/" className="inline-flex items-center gap-1.5 text-[10px] tracking-widest uppercase text-neutral-600 hover:text-black">
          <ArrowLeft size={13} /> Back to home
        </Link>
        <h1 id="login-title" className="mt-4 font-serif text-[34px] leading-tight font-bold">Welcome Back</h1>
        <p className="mt-1 text-[10px] tracking-[0.18em] uppercase text-neutral-600">Sign in to your account</p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-id" className={label}>Mobile number / User name</label>
            <div className={field}>
              <UserRound size={14} aria-hidden="true" />
              <input id="login-id" className={input} name="username" autoComplete="username" defaultValue={savedId} placeholder="Enter mobile number or user name" required />
            </div>
          </div>
          <div>
            <label htmlFor="login-password" className={label}>Password</label>
            <div className={field}>
              <LockKeyhole size={14} aria-hidden="true" />
              <input id="login-password" className={input} type={visible ? 'text' : 'password'} name="password" autoComplete="current-password" placeholder="Enter password" required />
              <button type="button" className="-mr-2 cursor-pointer p-2 hover:text-black" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <label className="flex cursor-pointer items-center gap-2 text-neutral-600">
              <input type="checkbox" name="remember" defaultChecked={!!savedId} className="size-3.5 accent-[#ad882f]" />
              Remember me
            </label>
            <button type="button" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)} className="cursor-pointer font-medium text-[#926607] hover:underline">Forgot password?</button>
          </div>
          {showHelp && <p className="text-xs text-neutral-700">Contact your store administrator to reset your password.</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="mt-1 h-10 w-full cursor-pointer rounded-full bg-[#c5a550] text-xs font-semibold tracking-wider text-white uppercase shadow-lg shadow-[#987119]/25 hover:bg-[#ab882e] disabled:opacity-60">
            {loading ? 'Signing in...' : 'Log in'}
          </button>
        </form>
        <p className="mt-5 border-t border-neutral-200 pt-4 text-center text-[10px] tracking-widest text-neutral-600 uppercase">Authorized staff access only</p>
      </section>
    </div>
  );
}
