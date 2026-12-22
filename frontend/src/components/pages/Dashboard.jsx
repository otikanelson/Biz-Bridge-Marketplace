// /dashboard — shows the dashboard for the logged-in account type.
import { useAuth } from '../../context/AuthContext';
import CustomerDashboard from '../dashboard/CustomerDashboard';
import ArtisanDashboard from '../dashboard/ArtisanDashboard';

export default function Dashboard() {
  const { userType } = useAuth();
  return userType === 'artisan' ? <ArtisanDashboard /> : <CustomerDashboard />;
}
