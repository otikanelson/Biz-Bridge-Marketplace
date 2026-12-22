// Enter the 6-digit code. While the app runs in demo-mail mode, the "email" is shown
// right here in a Demo Inbox panel, because visitors sign up with made-up addresses.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Inbox, MailCheck, RotateCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import * as authApi from '../../api/auth';
import StoreHeader from '../layout/StoreHeader';
import Footer from '../layout/Footer';
import Button from '../ui/Button';
import { timeAgo } from '../../utils/format';

const COOLDOWN = 60;

export default function VerifyEmail() {
  const { currentUser, isAuthenticated, isEmailVerified, loading, setCurrentUser, mailProvider } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from && location.state.from !== '/verify-email' ? location.state.from : '/dashboard';

  const [code, setCode] = useState('');
  const [status, setStatus] = useState({ type: null, message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [inbox, setInbox] = useState({ messages: [], loading: false });
  const [openMessage, setOpenMessage] = useState(0);
  const inputRef = useRef(null);
  const showInbox = mailProvider === 'demo';

  const loadInbox = useCallback(async () => {
    if (!showInbox) return;
    setInbox((s) => ({ ...s, loading: true }));
    try {
      const { messages } = await authApi.getDemoInbox();
      setInbox({ messages, loading: false });
      setOpenMessage(0);
    } catch {
      setInbox((s) => ({ ...s, loading: false }));
    }
  }, [showInbox]);

  useEffect(() => {
    if (isAuthenticated && !isEmailVerified) loadInbox();
  }, [isAuthenticated, isEmailVerified, loadInbox]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: '/verify-email' }} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setStatus({ type: 'error', message: 'Enter the 6-digit code.' });
      return;
    }
    setSubmitting(true);
    setStatus({ type: null, message: '' });
    try {
      const { user } = await authApi.verifyEmail(code);
      setCurrentUser(user);
      setStatus({ type: 'success', message: 'Email verified. Taking you back…' });
      setTimeout(() => navigate(from, { replace: true }), 900);
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
      if (err.code === 'TOO_MANY_ATTEMPTS' || err.code === 'CODE_EXPIRED') setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setStatus({ type: null, message: '' });
    try {
      const res = await authApi.resendVerification();
      setCooldown(res.retryAfterSeconds || COOLDOWN);
      setStatus({ type: 'info', message: showInbox ? 'New code sent. It is in your demo inbox.' : 'New code sent. Check your email.' });
      loadInbox();
    } catch (err) {
      if (err.data?.retryAfterSeconds) setCooldown(err.data.retryAfterSeconds);
      setStatus({ type: 'error', message: err.message });
    }
  };

  const message = inbox.messages[openMessage];

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <StoreHeader />
      <main className="flex-1 container mx-auto px-4 py-8 lg:py-12">
        <div className={`mx-auto grid gap-6 ${showInbox ? 'max-w-5xl lg:grid-cols-2' : 'max-w-md'}`}>
          <section className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 self-start">
            {isEmailVerified ? (
              <div className="text-center py-6">
                <ShieldCheck className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
                <h1 className="text-2xl font-semibold mb-2">Your email is verified</h1>
                <Button variant="dark" onClick={() => navigate(from)}>Continue</Button>
              </div>
            ) : (
              <>
                <MailCheck className="w-10 h-10 text-gray-900 mb-4" />
                <h1 className="text-2xl font-semibold text-gray-900">Verify your email</h1>
                <p className="text-gray-600 mt-2">
                  We sent a 6-digit code to <span className="font-medium text-gray-900">{currentUser?.email}</span>. It expires in 10 minutes.
                </p>

                <form onSubmit={submit} className="mt-6">
                  <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-2">Verification code</label>
                  <input
                    id="code"
                    ref={inputRef}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className="w-full text-center tracking-[0.6em] text-2xl font-semibold border border-gray-300 rounded-lg py-3 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {status.message && (
                    <p
                      role="status"
                      className={`mt-3 text-sm ${
                        status.type === 'error' ? 'text-red-700' : status.type === 'success' ? 'text-emerald-700' : 'text-gray-700'
                      }`}
                    >
                      {status.message}
                    </p>
                  )}
                  <Button type="submit" variant="primary" loading={submitting} className="w-full mt-5 py-2.5">
                    Verify email
                  </Button>
                </form>

                <div className="mt-5 flex items-center justify-between text-sm">
                  <span className="text-gray-500">Didn't get it?</span>
                  <button
                    onClick={resend}
                    disabled={cooldown > 0}
                    className="inline-flex items-center gap-1.5 font-medium text-sky-700 hover:underline disabled:text-gray-400 disabled:no-underline"
                  >
                    <RotateCw className="w-4 h-4" />
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>
                <button onClick={() => navigate('/services')} className="mt-6 text-sm text-gray-500 hover:text-gray-800 underline underline-offset-2">
                  Skip for now and keep browsing
                </button>
              </>
            )}
          </section>

          {showInbox && !isEmailVerified && (
            <section className="bg-white border border-gray-200 rounded-xl overflow-hidden self-start">
              <header className="px-5 py-4 border-b border-gray-200 flex items-start gap-3">
                <Inbox className="w-5 h-5 text-gray-700 mt-0.5" />
                <div className="flex-1">
                  <h2 className="font-semibold text-gray-900">Demo inbox</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    This project doesn't send real email. Messages that would be emailed to you appear here.
                  </p>
                </div>
                <Button size="sm" onClick={loadInbox} loading={inbox.loading}>Refresh</Button>
              </header>
              {inbox.messages.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-gray-500">No messages yet. Press "Resend code".</p>
              ) : (
                <>
                  <ul className="divide-y divide-gray-100 max-h-40 overflow-y-auto">
                    {inbox.messages.map((m, i) => (
                      <li key={m._id}>
                        <button
                          onClick={() => setOpenMessage(i)}
                          className={`w-full text-left px-5 py-2.5 text-sm flex justify-between gap-3 ${i === openMessage ? 'bg-amber-50' : 'hover:bg-gray-50'}`}
                        >
                          <span className="font-medium text-gray-900 truncate">{m.subject}</span>
                          <span className="text-gray-500 shrink-0">{timeAgo(m.createdAt)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {message && (
                    <article className="border-t border-gray-200 px-5 py-4 bg-gray-50">
                      <p className="text-xs text-gray-500 mb-3">To: {message.to}</p>
                      <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800">{message.text}</pre>
                    </article>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      </main>
      <Footer variant="simple" />
    </div>
  );
}
