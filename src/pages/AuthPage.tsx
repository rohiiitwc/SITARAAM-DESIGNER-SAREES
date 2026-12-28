import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

type Mode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { login, register } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        navigate(user.role === 'admin' ? '/admin' : '/account');
      } else if (mode === 'register') {
        await register(name, email, phone, password);
        navigate('/account');
      } else if (mode === 'forgot' && !otpSent) {
        const res = await apiFetch<{ message: string; demoOtp?: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setMessage(res.demoOtp ? `${res.message} (Dev OTP: ${res.demoOtp})` : res.message);
        setOtp('');
        setOtpSent(true);
      } else {
        const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, otp, newPassword }),
        });
        setMessage(res.message);
        setMode('login');
        setOtpSent(false);
        setOtp('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-[#F8F1E5] rounded-2xl border border-[#C6A15B]/45 p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-3xl font-semibold text-[#641B2E]">
            {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-xs text-[#38251D]/70">SITARAAM DESIGNER SAREES</p>
        </div>

        <div className="flex rounded-lg bg-[#FFF8EA] p-1 border border-[#C6A15B]/30 text-xs font-medium">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setMessage(''); }}
            className={`flex-1 py-2 rounded ${mode === 'login' ? 'bg-[#641B2E] text-[#FFF8EA]' : 'text-[#38251D]'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setMessage(''); }}
            className={`flex-1 py-2 rounded ${mode === 'register' ? 'bg-[#641B2E] text-[#FFF8EA]' : 'text-[#38251D]'}`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => { setMode('forgot'); setOtpSent(false); setError(''); setMessage(''); }}
            className={`flex-1 py-2 rounded ${mode === 'forgot' ? 'bg-[#641B2E] text-[#FFF8EA]' : 'text-[#38251D]'}`}
          >
            Forgot
          </button>
        </div>

        {error && <p role="alert" className="text-xs text-[#800020] bg-[#800020]/10 p-3 rounded">{error}</p>}
        {message && <p role="status" className="text-xs text-[#234B38] bg-[#234B38]/10 p-3 rounded">{message}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold uppercase tracking-wider mb-1">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-semibold uppercase tracking-wider mb-1">Mobile Number</label>
                <input
                  id="auth-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>
            </>
          )}

          {!(mode === 'forgot' && otpSent) && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold uppercase tracking-wider mb-1">Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold uppercase tracking-wider mb-1">Password</label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#38251D]/65 hover:text-[#641B2E] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'forgot' && otpSent && (
            <>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="reset-otp" className="block text-xs font-semibold uppercase tracking-wider">
                    6-Digit OTP
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setError('');
                      setMessage('');
                    }}
                    className="text-xs text-[#641B2E] hover:underline cursor-pointer"
                  >
                    Change email / Resend
                  </button>
                </div>
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm tracking-[0.25em] font-semibold"
                />
              </div>
              <div>
                <label htmlFor="reset-new-pw" className="block text-xs font-semibold uppercase tracking-wider mb-1">New Password</label>
                <div className="relative">
                  <input
                    id="reset-new-pw"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-3.5 pr-11 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-pressed={showNewPassword}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#38251D]/65 hover:text-[#641B2E] cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded bg-[#641B2E] text-[#FFF8EA] font-medium text-sm hover:bg-[#800020] disabled:opacity-60 transition-colors"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : otpSent
              ? 'Verify OTP & Update Password'
              : 'Send 6-Digit OTP'}
          </button>
        </form>
      </div>
    </div>
  );
}
