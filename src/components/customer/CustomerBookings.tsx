import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Calendar, Clock, MapPin, Phone, ArrowLeft, FileText, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { RateServiceDialog } from './RateServiceDialog';

interface Booking {
  id: string;
  booking_date: string;
  booking_time: string;
  status: string;
  total_price: number;
  notes: string | null;
  booking_code: string | null;
  shop_id: string;
  created_at: string;
  user_rating?: {
    rating: number;
    review: string | null;
  } | null;
  services: {
    name: string;
    description: string | null;
    duration_hours: number;
  };
  shops: {
    name: string;
    address: string;
    city: string;
    phone: string;
  };
}

interface CustomerBookingsProps {
  bookingType: 'upcoming' | 'completed' | 'all';
  onBack: () => void;
}

export const CustomerBookings = ({ bookingType, onBack }: CustomerBookingsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookingForRating, setSelectedBookingForRating] = useState<Booking | null>(null);
  const [rateDialogOpen, setRateDialogOpen] = useState(false);
  const [userRatings, setUserRatings] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    fetchBookings();
  }, [user, bookingType]);

  const handleRateService = (booking: Booking) => {
    setSelectedBookingForRating(booking);
    setRateDialogOpen(true);
  };

  const handleRatingSubmitted = () => {
    fetchBookings(); // Refresh bookings to update any changes
    setUserRatings(new Map()); // Clear ratings cache
  };

  const fetchBookings = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          booking_time,
          status,
          total_price,
          notes,
          booking_code,
          shop_id,
          created_at,
          services (
            name,
            description,
            duration_hours
          ),
          shops (
            name,
            address,
            city,
            phone
          )
        `)
        .eq('customer_id', user.id)
        .order('booking_date', { ascending: true })
        .order('booking_time', { ascending: true });

      // Filter by booking type
      if (bookingType === 'upcoming') {
        const today = new Date().toISOString().split('T')[0];
        query = query
          .gte('booking_date', today)
          .in('status', ['pending', 'confirmed']);
      } else if (bookingType === 'completed') {
        query = query.eq('status', 'completed');
      }

      const { data, error } = await query;

      if (error) throw error;

      const transformedBookings = (data || []).map((booking: any) => ({
        ...booking,
      }));

      // Fetch user ratings for completed bookings
      if (transformedBookings.length > 0) {
        const completedBookingIds = transformedBookings
          .filter(b => b.status === 'completed')
          .map(b => b.id);

        if (completedBookingIds.length > 0) {
          const { data: ratingsData } = await supabase
            .from('ratings')
            .select('booking_id, rating, review')
            .eq('customer_id', user.id)
            .in('booking_id', completedBookingIds);

          const ratingsMap = new Map();
          ratingsData?.forEach(rating => {
            ratingsMap.set(rating.booking_id, {
              rating: rating.rating,
              review: rating.review
            });
          });
          setUserRatings(ratingsMap);

          // Add user rating to booking data
          transformedBookings.forEach(booking => {
            booking.user_rating = ratingsMap.get(booking.id) || null;
          });
        }
      }

      setBookings(transformedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch bookings",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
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
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`h-3 w-3 ${i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
        />
      );
    }
    return <div className="flex gap-0.5">{stars}</div>;
  };

  const getTitle = () => {
    switch (bookingType) {
      case 'upcoming':
        return 'Upcoming Bookings';
      case 'completed':
        return 'Completed Bookings';
      default:
        return 'All Bookings';
    }
  };

  const getDescription = () => {
    switch (bookingType) {
      case 'upcoming':
        return 'Your scheduled appointments';
      case 'completed':
        return 'Your booking history';
      default:
        return 'All your bookings';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-4">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">{getTitle()}</h2>
        <p className="text-muted-foreground">{getDescription()}</p>
      </div>

      {bookings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No {bookingType} bookings
            </h3>
            <p className="text-muted-foreground">
              {bookingType === 'upcoming' 
                ? "You don't have any upcoming appointments." 
                : "You don't have any completed bookings."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <Card key={booking.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{booking.services.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {booking.shops.name} • {booking.shops.city}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(booking.status)}>
                    {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{formatDate(booking.booking_date)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{formatTime(booking.booking_time)} ({booking.services.duration_hours}h)</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{booking.shops.address}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{booking.shops.phone}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="text-right">
                      <span className="text-2xl font-bold text-green-600">
                        ₦{booking.total_price}
                      </span>
                    </div>
                    
                    {booking.services.description && (
                      <div className="text-sm text-muted-foreground">
                        <strong>Service:</strong> {booking.services.description}
                      </div>
                    )}
                    
                    {booking.notes && (
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <strong className="text-muted-foreground">Notes:</strong>
                            <p className="mt-1">{booking.notes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {booking.booking_code && (
                      <div className="bg-muted p-3 rounded-md border">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-foreground">Booking Code</p>
                            <p className="text-lg font-mono font-bold text-primary">
                              {booking.booking_code}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Use this code to rate your service experience
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            {booking.user_rating ? (
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground mb-1">Your Rating</p>
                                {renderStars(booking.user_rating.rating)}
                                <p className="text-xs text-green-600 font-medium mt-1">Already Rated</p>
                                {booking.user_rating.review && (
                                  <p className="text-xs text-muted-foreground mt-1 max-w-[200px] truncate">
                                    "{booking.user_rating.review}"
                                  </p>
                                )}
                              </div>
                            ) : (
                              booking.status === 'completed' && (
                                <Button
                                  size="sm"
                                  onClick={() => handleRateService(booking)}
                                  className="flex items-center gap-2"
                                >
                                  <Star className="h-3 w-3" />
                                  Rate Service
                                </Button>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    
                    <div className="text-xs text-muted-foreground text-right">
                      Booked: {new Date(booking.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RateServiceDialog
        booking={selectedBookingForRating}
        open={rateDialogOpen}
        onOpenChange={setRateDialogOpen}
        onRatingSubmitted={handleRatingSubmitted}
      />
    </div>
  );
};