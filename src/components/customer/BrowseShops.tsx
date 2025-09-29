import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { MapPin, Phone, Mail, Star, ArrowRight, Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Shop {
  id: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  phone: string;
  email: string | null;
  image_url: string | null;
  is_active: boolean;
  services_count?: number;
  average_rating?: number;
}

interface BrowseShopsProps {
  onShopSelect?: (shop: Shop) => void;
}

export const BrowseShops = ({ onShopSelect }: BrowseShopsProps) => {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async () => {
    try {
      // Fetch active shops with services count and ratings
      const { data: shopsData, error: shopsError } = await supabase
        .from('shops')
        .select(`
          id,
          name,
          description,
          address,
          city,
          phone,
          email,
          image_url,
          is_active
        `)
        .eq('is_active', true)
        .order('name');

      if (shopsError) throw shopsError;

      // Enhance shops with services count and ratings
      const enhancedShops = await Promise.all(
        (shopsData || []).map(async (shop) => {
          // Get services count
          const { count: servicesCount } = await supabase
            .from('services')
            .select('*', { count: 'exact', head: true })
            .eq('shop_id', shop.id)
            .eq('is_active', true);

          // Get average rating
          const { data: ratingsData } = await supabase
            .from('ratings')
            .select('rating')
            .eq('shop_id', shop.id);

          const averageRating = ratingsData && ratingsData.length > 0
            ? ratingsData.reduce((sum, r) => sum + r.rating, 0) / ratingsData.length
            : 0;

          return {
            ...shop,
            services_count: servicesCount || 0,
            average_rating: Math.round(averageRating * 10) / 10,
          };
        })
      );

      setShops(enhancedShops);
    } catch (error) {
      console.error('Error fetching shops:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch shops",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        <p className="text-muted-foreground mt-4">Loading shops...</p>
      </div>
    );
  }

  if (shops.length === 0) {
    return (
      <div className="text-center py-12">
        <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Active Shops</h3>
        <p className="text-muted-foreground">
          There are currently no active shops available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Available Shops</h2>
        <p className="text-muted-foreground">
          Browse and discover services from {shops.length} active shop{shops.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {shops.map((shop) => (
          <Card key={shop.id} className="hover:shadow-lg transition-shadow cursor-pointer group">
            <CardHeader className="pb-3">
              {shop.image_url && (
                <div className="w-full h-32 rounded-lg overflow-hidden mb-3">
                  <img
                    src={shop.image_url}
                    alt={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
              )}
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{shop.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <MapPin className="h-3 w-3 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{shop.city}</span>
                  </div>
                </div>
                {shop.average_rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">{shop.average_rating}</span>
                  </div>
                )}
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              {shop.description && (
                <CardDescription className="mb-3 line-clamp-2">
                  {shop.description}
                </CardDescription>
              )}
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{shop.address}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-3 w-3" />
                  <span>{shop.phone}</span>
                </div>
                {shop.email && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    <span className="truncate">{shop.email}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-xs">
                  {shop.services_count} service{shop.services_count !== 1 ? 's' : ''}
                </Badge>
                <Button 
                  size="sm" 
                  onClick={() => onShopSelect?.(shop)}
                  className="group-hover:bg-primary group-hover:text-primary-foreground"
                >
                  View Services
                  <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};