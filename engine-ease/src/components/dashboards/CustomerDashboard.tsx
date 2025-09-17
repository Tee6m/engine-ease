import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Calendar, Clock, CheckCircle, Building2 } from 'lucide-react';
import { BrowseShops } from '@/components/customer/BrowseShops';
import { ViewShopServices } from '@/components/customer/ViewShopServices';
import { CustomerBookings } from '@/components/customer/CustomerBookings';
import { RecentBookings } from '@/components/customer/RecentBookings';

interface CustomerStats {
  totalBookings: number;
  upcomingBookings: number;
  completedBookings: number;
}

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerStats>({
    totalBookings: 0,
    upcomingBookings: 0,
    completedBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showBrowseShops, setShowBrowseShops] = useState(false);
  const [selectedShop, setSelectedShop] = useState<any>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'upcoming' | 'completed' | 'all'>('dashboard');

  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!user) return;

      try {
        // Fetch all bookings for this customer
        const { data: bookingsData, count: totalCount } = await supabase
          .from('bookings')
          .select('status', { count: 'exact' })
          .eq('customer_id', user.id);

        // Count by status
        const upcomingCount = bookingsData?.filter(b => 
          b.status === 'pending' || b.status === 'confirmed'
        ).length || 0;
        
        const completedCount = bookingsData?.filter(b => 
          b.status === 'completed'
        ).length || 0;

        setStats({
          totalBookings: totalCount || 0,
          upcomingBookings: upcomingCount,
          completedBookings: completedCount,
        });
      } catch (error) {
        console.error('Error fetching customer stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerData();
  }, [user]);

  const handleBrowseShopsClick = () => {
    setShowBrowseShops(true);
  };

  const handleBackToDashboard = () => {
    setShowBrowseShops(false);
    setSelectedShop(null);
    setCurrentView('dashboard');
  };

  const handleShopSelect = (shop: any) => {
    setSelectedShop(shop);
  };

  const handleBackToShops = () => {
    setSelectedShop(null);
  };

  const handleBookService = (service: any) => {
    // TODO: Implement booking functionality
    console.log('Booking service:', service, 'from shop:', selectedShop);
  };

  const handleStatCardClick = (cardTitle: string) => {
    if (cardTitle === 'Browse Shops') {
      handleBrowseShopsClick();
    } else if (cardTitle === 'Total Bookings') {
      setCurrentView('all');
    } else if (cardTitle === 'Upcoming') {
      setCurrentView('upcoming');
    } else if (cardTitle === 'Completed') {
      setCurrentView('completed');
    }
  };

  // Show bookings view
  if (currentView !== 'dashboard') {
    return (
      <CustomerBookings 
        bookingType={currentView as 'upcoming' | 'completed' | 'all'}
        onBack={handleBackToDashboard}
      />
    );
  }

  // Show shop services view
  if (selectedShop) {
    return (
      <ViewShopServices 
        shop={selectedShop}
        onBack={handleBackToShops}
        onBookService={handleBookService}
      />
    );
  }

  // Show browse shops view
  if (showBrowseShops) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button 
            variant="outline" 
            onClick={handleBackToDashboard}
            className="flex items-center gap-2"
          >
            ← Back to Dashboard
          </Button>
        </div>
        <BrowseShops onShopSelect={handleShopSelect} />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      description: 'All time bookings',
      icon: Calendar,
    },
    {
      title: 'Upcoming',
      value: stats.upcomingBookings,
      description: 'Scheduled bookings',
      icon: Clock,
    },
    {
      title: 'Completed',
      value: stats.completedBookings,
      description: 'Finished services',
      icon: CheckCircle,
    },
    {
      title: 'Browse Shops',
      value: '',
      description: 'Find new services',
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Customer Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your bookings and discover new services
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card 
            key={card.title} 
            className="cursor-pointer hover:bg-accent transition-colors"
            onClick={() => handleStatCardClick(card.title)}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {card.value !== '' ? (
                <>
                  <div className="text-2xl font-bold">
                    {loading ? '-' : card.value}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {card.description}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {card.description}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Bookings</CardTitle>
            <CardDescription>Your latest service bookings</CardDescription>
          </CardHeader>
          <CardContent>
            <RecentBookings onViewAll={() => setCurrentView('all')} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>What would you like to do?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              className="w-full justify-start"
              onClick={handleBrowseShopsClick}
            >
              <Building2 className="mr-2 h-4 w-4" />
              Browse Available Shops
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <Calendar className="mr-2 h-4 w-4" />
              Book a Service
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CustomerDashboard;