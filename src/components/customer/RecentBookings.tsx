import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Calendar, Clock, ArrowRight } from 'lucide-react';

interface RecentBooking {
  id: string;
  booking_date: string;
  booking_time: string;
  status: string;
  total_price: number;
  service: {
    name: string;
  };
  shop: {
    name: string;
  };
}

interface RecentBookingsProps {
  onViewAll: () => void;
}

export const RecentBookings = ({ onViewAll }: RecentBookingsProps) => {
  const { user } = useAuth();
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecentBookings();
  }, [user]);

  const fetchRecentBookings = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          booking_time,
          status,
          total_price,
          services (
            name
          ),
          shops (
            name
          )
        `)
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) throw error;

      // Transform the data
      const transformedBookings = (data || []).map((booking: any) => ({
        ...booking,
        service: booking.services,
        shop: booking.shops,
      }));

      setRecentBookings(transformedBookings);
    } catch (error) {
      console.error('Error fetching recent bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const time = new Date();
    time.setHours(parseInt(hours), parseInt(minutes));
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-16 bg-muted rounded-lg"></div>
          </div>
        ))}
      </div>
    );
  }

  if (recentBookings.length === 0) {
    return (
      <div className="text-center py-6">
        <Calendar className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No bookings yet</p>
        <p className="text-xs text-muted-foreground">Start by browsing available shops</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recentBookings.map((booking) => (
        <Card key={booking.id} className="p-3">
          <CardContent className="p-0">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-sm truncate">{booking.service.name}</h4>
                  <Badge className={`text-xs ${getStatusColor(booking.status)}`}>
                    {booking.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(booking.booking_date)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{formatTime(booking.booking_time)}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {booking.shop.name}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-sm text-green-600">
                  ₦{booking.total_price}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      
      <Button 
        variant="outline" 
        className="w-full mt-4" 
        onClick={onViewAll}
      >
        View All Bookings
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </div>
  );
};