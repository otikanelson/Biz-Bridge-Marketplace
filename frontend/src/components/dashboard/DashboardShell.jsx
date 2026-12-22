import StoreHeader from '../layout/StoreHeader';
import Footer from '../layout/Footer';

export default function DashboardShell({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <StoreHeader activePage="dashboard" />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:py-8">{children}</main>
      <Footer variant="simple" />
    </div>
  );
}
