import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Calendar, DollarSign, Star, Wrench, Plus, Building2 } from 'lucide-react';
import { CreateServiceDialog } from '@/components/shop/CreateServiceDialog';
import { ServicesList } from '@/components/shop/ServicesList';
import { ShopDetails } from '@/components/shop/ShopDetails';
import BookingsManagement from '@/components/shop/BookingsManagement';

interface ShopStats {
  totalBookings: number;
  totalRevenue: number;
  averageRating: number;
  totalServices: number;
}

interface Shop {
  id: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  phone: string;
  email: string | null;
  is_active: boolean;
}

const ShopOwnerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<ShopStats>({
    totalBookings: 0,
    totalRevenue: 0,
    averageRating: 0,
    totalServices: 0,
  });
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [createServiceOpen, setCreateServiceOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const fetchShopData = async () => {
      if (!user) return;

      try {
        // Check if shop exists
        const { data: shopData, error: shopError } = await supabase
          .from('shops')
          .select('*')
          .eq('owner_id', user.id)
          .single();

        if (shopError || !shopData) {
          setShop(null);
          setLoading(false);
          return;
        }

        setShop(shopData);

        // Fetch bookings for this shop
        const { data: bookingsData, count: bookingsCount } = await supabase
          .from('bookings')
          .select('total_price', { count: 'exact' })
          .eq('shop_id', shopData.id);

        // Calculate total revenue
        const totalRevenue = bookingsData?.reduce((sum, booking) => 
          sum + parseFloat(booking.total_price?.toString() || '0'), 0) || 0;

        // Fetch services count
        const { count: servicesCount } = await supabase
          .from('services')
          .select('*', { count: 'exact', head: true })
          .eq('shop_id', shopData.id);

        // Fetch ratings for this shop
        const { data: ratingsData } = await supabase
          .from('ratings')
          .select('rating')
          .eq('shop_id', shopData.id);

        const avgRating = ratingsData && ratingsData.length > 0
          ? ratingsData.reduce((sum, r) => sum + r.rating, 0) / ratingsData.length
          : 0;

        setStats({
          totalBookings: bookingsCount || 0,
          totalRevenue,
          averageRating: Math.round(avgRating * 10) / 10,
          totalServices: servicesCount || 0,
        });
      } catch (error) {
        console.error('Error fetching shop stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchShopData();
  }, [user, refreshTrigger]);

  const handleServiceCreated = () => {
    setCreateServiceOpen(false);
    setRefreshTrigger(prev => prev + 1);
  };

  if (!shop && !loading) {
    return (
      <div className="text-center py-12">
        <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          No Shop Assigned
        </h2>
        <p className="text-muted-foreground mb-6">
          You don't have a shop assigned yet. Please contact an administrator to create your shop.
        </p>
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
      title: 'Total Revenue',
      value: `₦${stats.totalRevenue.toFixed(2)}`,
      description: 'All time earnings',
      icon: DollarSign,
    },
    {
      title: 'Average Rating',
      value: stats.averageRating || 'N/A',
      description: 'Customer satisfaction',
      icon: Star,
    },
    {
      title: 'Services',
      value: stats.totalServices,
      description: 'Active services',
      icon: Wrench,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Shop Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your shop and track your business performance
          </p>
        </div>
        {shop && (
          <Button onClick={() => setCreateServiceOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Service
          </Button>
        )}
      </div>

      {shop && (
        <>
          <ShopDetails shop={shop} />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => (
              <Card key={card.title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {card.title}
                  </CardTitle>
                  <card.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {loading ? '-' : card.value}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {card.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6">
            <BookingsManagement shopId={shop.id} refreshTrigger={refreshTrigger} />
            
            <Card>
              <CardHeader>
                <CardTitle>Services Management</CardTitle>
                <CardDescription>Manage your shop's services</CardDescription>
              </CardHeader>
              <CardContent>
                <ServicesList shopId={shop.id} refreshTrigger={refreshTrigger} />
              </CardContent>
            </Card>
          </div>

          <CreateServiceDialog 
            open={createServiceOpen} 
            onOpenChange={setCreateServiceOpen}
            onServiceCreated={handleServiceCreated}
            shopId={shop.id}
          />
        </>
      )}
    </div>
  );
};

export default ShopOwnerDashboard;