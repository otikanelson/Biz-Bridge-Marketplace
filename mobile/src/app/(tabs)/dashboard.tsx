import { TabHeader } from '@/components/layout/Header';
import { Gate } from '@/components/layout/Gate';
import { ArtisanDashboard } from '@/components/orders/ArtisanDashboard';
import { CustomerDashboard } from '@/components/orders/CustomerDashboard';
import { useAuth } from '@/context/AuthContext';

/** Same address as the website: customers see their orders, artisans their seller dashboard. */
export default function Dashboard() {
  const { isArtisan } = useAuth();
  return (
    <Gate title="Your orders" why="Sign in to follow your requests and bookings." header={<TabHeader title="Orders" />} inTabs>
      {isArtisan ? <ArtisanDashboard /> : <CustomerDashboard />}
    </Gate>
  );
}
