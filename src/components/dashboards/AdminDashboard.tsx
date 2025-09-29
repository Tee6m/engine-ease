import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Building2, Calendar, Users, Star, Plus } from 'lucide-react';
import { CreateShopDialog } from '@/components/admin/CreateShopDialog';
import { ShopsList } from '@/components/admin/ShopsList';

interface DashboardStats {
  totalShops: number;
  totalBookings: number;
  totalUsers: number;
  averageRating: number;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalShops: 0,
    totalBookings: 0,
    totalUsers: 0,
    averageRating: 0,
  });
  const [loading, setLoading] = useState(true);
  const [createShopOpen, setCreateShopOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch shops count
        const { count: shopsCount } = await supabase
          .from('shops')
          .select('*', { count: 'exact', head: true });

        // Fetch bookings count
        const { count: bookingsCount } = await supabase
          .from('bookings')
          .select('*', { count: 'exact', head: true });

        // Fetch users count
        const { count: usersCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true });

        // Fetch average rating
        const { data: ratingsData } = await supabase
          .from('ratings')
          .select('rating');

        const avgRating = ratingsData && ratingsData.length > 0
          ? ratingsData.reduce((sum, r) => sum + r.rating, 0) / ratingsData.length
          : 0;

        setStats({
          totalShops: shopsCount || 0,
          totalBookings: bookingsCount || 0,
          totalUsers: usersCount || 0,
          averageRating: Math.round(avgRating * 10) / 10,
        });
      } catch (error) {
        console.error('Error fetching admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [refreshTrigger]);

  const handleShopCreated = () => {
    setCreateShopOpen(false);
    setRefreshTrigger(prev => prev + 1);
  };

  const statCards = [
    {
      title: 'Total Shops',
      value: stats.totalShops,
      description: 'Active shops on platform',
      icon: Building2,
    },
    {
      title: 'Total Bookings',
      value: stats.totalBookings,
      description: 'All time bookings',
      icon: Calendar,
    },
    {
      title: 'Total Users',
      value: stats.totalUsers,
      description: 'Registered users',
      icon: Users,
    },
    {
      title: 'Average Rating',
      value: stats.averageRating,
      description: 'Platform average',
      icon: Star,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your platform performance and statistics
          </p>
        </div>
        <Button onClick={() => setCreateShopOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Shop
        </Button>
      </div>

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

      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Shops Management</CardTitle>
            <CardDescription>Manage all shops on the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <ShopsList refreshTrigger={refreshTrigger} />
          </CardContent>
        </Card>
      </div>

      <CreateShopDialog 
        open={createShopOpen} 
        onOpenChange={setCreateShopOpen}
        onShopCreated={handleShopCreated}
      />
    </div>
  );
};

export default AdminDashboard;