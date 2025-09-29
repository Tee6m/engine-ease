import { useAuth } from '@/hooks/useAuth';
import { useLocation } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import AdminDashboard from '@/components/dashboards/AdminDashboard';
import ShopOwnerDashboard from '@/components/dashboards/ShopOwnerDashboard';
import CustomerDashboard from '@/components/dashboards/CustomerDashboard';
import { BrowseShops } from '@/components/customer/BrowseShops';
import { CustomerBookings } from '@/components/customer/CustomerBookings';

import { SettingsPage } from '@/components/common/SettingsPage';
import ShopReviews from '@/components/shop/ShopReviews';

const Dashboard = () => {
  const { userRole } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  const renderContent = () => {
    // Handle specific routes based on path
    switch (currentPath) {
      // Customer routes
      case '/shops':
        return <BrowseShops />;
      case '/bookings':
        return <CustomerBookings bookingType="all" onBack={() => window.history.back()} />;
      case '/book':
        return <BrowseShops />;
      case '/settings':
        return <SettingsPage />;

      // Shop owner routes  
      case '/shop':
        return <ShopOwnerDashboard />;
      case '/shop/services':
        return <ShopOwnerDashboard />;
      case '/shop/bookings':
        return <CustomerBookings bookingType="all" onBack={() => window.history.back()} />;
      case '/shop/reviews':
        return <ShopReviews />;
      case '/shop/settings':
        return <SettingsPage />;

      // Admin routes
      case '/admin/shops':
        return <AdminDashboard />;
      case '/admin/bookings':
        return <CustomerBookings bookingType="all" onBack={() => window.history.back()} />;
      case '/admin/users':
        return <SettingsPage />; // Placeholder for user management
      case '/admin/settings':
        return <SettingsPage />;

      // Default dashboard route
      case '/dashboard':
      default:
        return renderDashboardByRole();
    }
  };

  const renderDashboardByRole = () => {
    switch (userRole) {
      case 'admin':
        return <AdminDashboard />;
      case 'shop_owner':
        return <ShopOwnerDashboard />;
      case 'customer':
        return <CustomerDashboard />;
      default:
        return (
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold text-muted-foreground">
              Loading dashboard...
            </h2>
          </div>
        );
    }
  };

  return (
    <DashboardLayout>
      {renderContent()}
    </DashboardLayout>
  );
};

export default Dashboard;