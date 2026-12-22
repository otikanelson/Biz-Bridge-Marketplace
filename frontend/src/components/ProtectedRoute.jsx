// Guards a route: sends anonymous visitors to /login (and back afterwards),
// and shows a friendly message when the account type can't use the page.
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedUserTypes = ['customer', 'artisan', 'admin'], requireVerifiedEmail = false }) => {
  const { isAuthenticated, userType, loading, isEmailVerified } = useAuth();
  const location = useLocation();
  const here = location.pathname + location.search;

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="h-10 w-10 rounded-full border-4 border-gray-300 border-t-red-500 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" state={{ from: here }} replace />;
  if (requireVerifiedEmail && !isEmailVerified) return <Navigate to="/verify-email" state={{ from: here }} replace />;

  if (!allowedUserTypes.includes(userType)) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100 px-4">
        <div className="bg-white border border-gray-200 rounded-lg p-8 max-w-md text-center">
          <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="text-xl font-semibold mb-2">This page isn't for your account type</h1>
          <p className="text-gray-600 mb-6">It's available to {allowedUserTypes.join(' and ')} accounts.</p>
          <Link to="/dashboard" className="inline-block bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-gray-700">
            Go to your dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
