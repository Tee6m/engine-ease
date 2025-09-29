import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Star, MessageSquare, Users, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_hours: number;
}

interface Rating {
  id: string;
  rating: number;
  review: string | null;
  created_at: string;
  customer_id: string;
  profiles: {
    full_name: string;
  };
}

interface ServiceRating extends Service {
  ratings: Rating[];
  averageRating: number;
  totalRatings: number;
}

const ShopReviews = () => {
  const { user } = useAuth();
  const [serviceRatings, setServiceRatings] = useState<ServiceRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [shopId, setShopId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchShopReviews = async () => {
      if (!user) return;

      try {
        // First, get the shop ID for the current user
        const { data: shopData, error: shopError } = await supabase
          .from('shops')
          .select('id')
          .eq('owner_id', user.id)
          .single();

        if (shopError || !shopData) {
          setLoading(false);
          return;
        }

        setShopId(shopData.id);

        // Fetch services for this shop
        const { data: services, error: servicesError } = await supabase
          .from('services')
          .select('*')
          .eq('shop_id', shopData.id)
          .eq('is_active', true)
          .order('name');

        if (servicesError) throw servicesError;

        // Fetch ratings for this shop with customer profiles
        const { data: ratings, error: ratingsError } = await supabase
          .from('ratings')
          .select(`
            *,
            profiles!ratings_customer_id_fkey(full_name),
            bookings!ratings_booking_id_fkey(service_id)
          `)
          .eq('shop_id', shopData.id)
          .order('created_at', { ascending: false });

        if (ratingsError) throw ratingsError;

        // Group ratings by service
        const serviceRatingsMap = new Map<string, ServiceRating>();
        
        // Initialize all services
        services?.forEach(service => {
          serviceRatingsMap.set(service.id, {
            ...service,
            ratings: [],
            averageRating: 0,
            totalRatings: 0,
          });
        });

        // Add ratings to their respective services
        ratings?.forEach(rating => {
          const serviceId = (rating.bookings as any)?.service_id;
          if (serviceId && serviceRatingsMap.has(serviceId)) {
            const serviceRating = serviceRatingsMap.get(serviceId)!;
            serviceRating.ratings.push(rating);
          }
        });

        // Calculate averages
        const result = Array.from(serviceRatingsMap.values()).map(service => {
          const totalRatings = service.ratings.length;
          const averageRating = totalRatings > 0 
            ? service.ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings 
            : 0;
          
          return {
            ...service,
            averageRating: Math.round(averageRating * 10) / 10,
            totalRatings,
          };
        });

        setServiceRatings(result);
      } catch (error) {
        console.error('Error fetching reviews:', error);
        toast({
          title: "Error",
          description: "Failed to load reviews. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchShopReviews();
  }, [user, toast]);

  const renderStars = (rating: number, size: 'sm' | 'md' = 'md') => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const starSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Star key={i} className={`${starSize} fill-yellow-400 text-yellow-400`} />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <div key={i} className="relative">
            <Star className={`${starSize} text-gray-300`} />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star className={`${starSize} fill-yellow-400 text-yellow-400`} />
            </div>
          </div>
        );
      } else {
        stars.push(
          <Star key={i} className={`${starSize} text-gray-300`} />
        );
      }
    }

    return <div className="flex gap-1">{stars}</div>;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reviews & Ratings</h1>
          <p className="text-muted-foreground">Loading reviews...</p>
        </div>
      </div>
    );
  }

  if (!shopId) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reviews & Ratings</h1>
          <p className="text-muted-foreground">No shop found. Please contact an administrator.</p>
        </div>
      </div>
    );
  }

  const totalReviews = serviceRatings.reduce((sum, service) => sum + service.totalRatings, 0);
  const overallAverage = totalReviews > 0 
    ? serviceRatings.reduce((sum, service) => sum + (service.averageRating * service.totalRatings), 0) / totalReviews
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Reviews & Ratings</h1>
        <p className="text-muted-foreground">
          Monitor customer feedback and service performance
        </p>
      </div>

      {/* Overall Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReviews}</div>
            <p className="text-xs text-muted-foreground">Across all services</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallAverage.toFixed(1)}</div>
            <div className="flex items-center gap-2 mt-1">
              {renderStars(overallAverage, 'sm')}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rated Services</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {serviceRatings.filter(s => s.totalRatings > 0).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Out of {serviceRatings.length} services
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Services with Ratings */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Service Reviews</h2>
        
        {serviceRatings.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No services found.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {serviceRatings.map((service) => (
              <Card key={service.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">{service.name}</CardTitle>
                      {service.description && (
                        <CardDescription className="mt-1">
                          {service.description}
                        </CardDescription>
                      )}
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-lg font-semibold text-green-600">
                          ₦{service.price}
                        </span>
                        <Badge variant="outline">
                          {service.duration_hours}h duration
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      {service.totalRatings > 0 ? (
                        <>
                          <div className="flex items-center gap-2 justify-end mb-1">
                            {renderStars(service.averageRating)}
                            <span className="font-semibold">
                              {service.averageRating.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Users className="h-3 w-3" />
                            <span>{service.totalRatings} review{service.totalRatings !== 1 ? 's' : ''}</span>
                          </div>
                        </>
                      ) : (
                        <div className="text-muted-foreground text-sm">
                          No reviews yet
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                {service.ratings.length > 0 && (
                  <CardContent>
                    <h4 className="font-semibold mb-4">Customer Reviews</h4>
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {service.ratings.map((rating) => (
                        <div key={rating.id} className="border-b pb-4 last:border-b-0">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                              {renderStars(rating.rating, 'sm')}
                              <span className="font-medium">
                                {rating.profiles.full_name}
                              </span>
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(rating.created_at)}
                            </span>
                          </div>
                          {rating.review && (
                            <p className="text-muted-foreground text-sm">
                              "{rating.review}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShopReviews;