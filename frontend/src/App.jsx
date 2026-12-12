import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Import components
import HomePage from './components/pages/Home';
import Login from './components/pages/Login';
import Signup from './components/pages/Signup';
import Dashboard from './components/pages/Dashboard';
import Profile from './components/pages/Profile';
import ProfileEdit from './components/pages/ProfileEdit';
import ServiceView from './components/pages/ServiceView';
import ServiceSearch from './components/pages/ServiceSearch';
import ServicesAdd from './components/pages/ServicesAdd';
import ServicesManagement from './components/pages/ServicesManagement';
import About from './components/pages/About';
import Unauthorized from './components/pages/Unauthorized';
import ServiceRequestInbox from './components/pages/ServiceRequestInbox';
import CustomerRequestHistory from './components/pages/CustomerRequestHistory';
import MyBookings from './components/pages/MyBookings';
import MyWork from './components/pages/Mywork';
import ProtectedRoute from './components/ProtectedRoute';
// ... other imports and components

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/services" element={<ServiceSearch />} />
            <Route path="/services/:serviceId" element={<ServiceView />} />
            
            {/* About Page */}
            <Route path="/about" element={<About />} />
            
            {/* Redirects for old legal/info pages */}
            <Route path="/contact" element={<Navigate to="/about" replace />} />
            <Route path="/privacy" element={<Navigate to="/about" replace />} />
            <Route path="/terms" element={<Navigate to="/about" replace />} />
            <Route path="/faq" element={<Navigate to="/about" replace />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            
            {/* Service Request Pages */}
            <Route path="/service-requests/inbox" element={
              <ProtectedRoute allowedUserTypes={['artisan']}>
                <ServiceRequestInbox />
              </ProtectedRoute>
            } />
            <Route path="/customer-requests/history" element={
                <ProtectedRoute allowedUserTypes={['customer']}>
                <CustomerRequestHistory />
              </ProtectedRoute>
            } />
            
            {/* Booking Pages */}
            <Route path="/bookings/my-bookings" element={
              <ProtectedRoute allowedUserTypes={['customer']}>
                <MyBookings />
              </ProtectedRoute>
            } />
            <Route path="/bookings/my-work" element={
              <ProtectedRoute allowedUserTypes={['artisan']}>
                <MyWork />
              </ProtectedRoute>
            } />

            {/* DYNAMIC PROFILE ROUTES - This is the key fix */}
            
            {/* Own Profile Route - /profile (no userId) */}
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            
            Profile Edit Route - for editing own profile
            <Route path="/profile/edit" element={
              <ProtectedRoute>
                <ProfileEdit />
              </ProtectedRoute>
            } />
            
            {/* Other User's Profile Route - /profile/:userId */}
            <Route path="/profile/:userId" element={<Profile />} />
            
            {/* Alternative Public Profile Route - /user/:userId (legacy support) */}
            <Route path="/user/:userId" element={<Profile />} />
            
            {/* Protected Routes - All Users */}
            <Route path="/dashboard" element={
              <ProtectedRoute allowedUserTypes={['customer', 'artisan']}>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            {/* Artisan Only Routes */}
            <Route path="/ServicesAdd" element={
              <ProtectedRoute allowedUserTypes={['artisan']}>
                <ServicesAdd />
              </ProtectedRoute>
            } />
            <Route path="/ServicesAdd/:id" element={
              <ProtectedRoute allowedUserTypes={['artisan']}>
                <ServicesAdd />
              </ProtectedRoute>
            } />
            <Route path="/ServicesManagement" element={
              <ProtectedRoute allowedUserTypes={['artisan']}>
                <ServicesManagement />
              </ProtectedRoute>
            } />
            
            {/* Catch-all route for 404 */}
            <Route path="*" element={
              <div className="flex items-center justify-center h-screen bg-gray-50">
                <div className="text-center">
                  <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
                  <p className="text-xl text-gray-600 mb-8">Oops! Page not found</p>
                  <p className="text-gray-500 mb-8">The page you're looking for doesn't exist.</p>
                  <div className="space-x-4">
                    <button 
                      onClick={() => window.location.href = '/'}
                      className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 transition-colors"
                    >
                      Go Home
                    </button>
                    <button 
                      onClick={() => window.history.back()}
                      className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
                    >
                      Go Back
                    </button>
                  </div>
                </div>
              </div>
            } />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;