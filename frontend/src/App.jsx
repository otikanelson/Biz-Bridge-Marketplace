import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import AuthEvents from './components/auth/AuthEvents';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './components/pages/Home';
import Login from './components/pages/Login';
import Signup from './components/pages/Signup';
import VerifyEmail from './components/pages/VerifyEmail';
import Dashboard from './components/pages/Dashboard';
import Profile from './components/pages/Profile';
import ProfileEdit from './components/pages/ProfileEdit';
import ServiceView from './components/pages/ServiceView';
import ServiceSearch from './components/pages/ServiceSearch';
import ServicesAdd from './components/pages/ServicesAdd';
import ServicesManagement from './components/pages/ServicesManagement';
import About from './components/pages/About';
import NotFound from './components/pages/NotFound';

const artisanOnly = (el) => <ProtectedRoute allowedUserTypes={['artisan']}>{el}</ProtectedRoute>;
const signedIn = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <AuthEvents />
          <Routes>
            {/* Browsing */}
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServiceSearch />} />
            <Route path="/services/:serviceId" element={<ServiceView />} />
            <Route path="/profile/:userId" element={<Profile />} />
            <Route path="/user/:userId" element={<Profile />} />
            <Route path="/about" element={<About />} />

            {/* Accounts */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/dashboard" element={signedIn(<Dashboard />)} />
            <Route path="/profile" element={signedIn(<Profile />)} />
            <Route path="/profile/edit" element={signedIn(<ProfileEdit />)} />

            {/* Artisan tools */}
            <Route path="/ServicesAdd" element={artisanOnly(<ServicesAdd />)} />
            <Route path="/ServicesAdd/:id" element={artisanOnly(<ServicesAdd />)} />
            <Route path="/ServicesManagement" element={artisanOnly(<ServicesManagement />)} />

            {/* Older links now live inside the dashboards */}
            <Route path="/bookings" element={<Navigate to="/dashboard" replace />} />
            <Route path="/bookings/my-bookings" element={<Navigate to="/dashboard" replace />} />
            <Route path="/customer-requests/history" element={<Navigate to="/dashboard?filter=open" replace />} />
            <Route path="/bookings/my-work" element={<Navigate to="/dashboard?tab=jobs" replace />} />
            <Route path="/service-requests/inbox" element={<Navigate to="/dashboard?tab=requests" replace />} />
            {['/contact', '/privacy', '/terms', '/faq', '/unauthorized'].map((p) => (
              <Route key={p} path={p} element={<Navigate to={p === '/unauthorized' ? '/dashboard' : '/about'} replace />} />
            ))}

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}
