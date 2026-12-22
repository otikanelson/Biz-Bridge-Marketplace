// Shown under the header while a logged-in user still has to confirm their email.
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MailCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmailBanner() {
  const { isAuthenticated, isEmailVerified, isDemo, emailVerificationRequired } = useAuth();
  const location = useLocation();
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('hideVerifyBanner') === '1');

  if (!isAuthenticated || isEmailVerified || isDemo || !emailVerificationRequired || hidden) return null;
  if (location.pathname === '/verify-email') return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900">
      <div className="container mx-auto px-4 py-2 flex items-center gap-3 text-sm">
        <MailCheck className="w-4 h-4 shrink-0" />
        <p className="flex-1">Verify your email to send requests and book services.</p>
        <Link
          to="/verify-email"
          state={{ from: location.pathname + location.search }}
          className="font-semibold underline underline-offset-2 hover:text-amber-700"
        >
          Verify now
        </Link>
        <button
          onClick={() => {
            sessionStorage.setItem('hideVerifyBanner', '1');
            setHidden(true);
          }}
          className="p-1 rounded hover:bg-amber-100"
          aria-label="Hide for this session"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
