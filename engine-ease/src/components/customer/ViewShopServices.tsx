import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Clock, DollarSign, ArrowLeft, Calendar, Star, MapPin, Phone, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { BookServiceDialog } from './BookServiceDialog';

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_hours: number;
  is_active: boolean;
}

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
  average_rating?: number;
}

interface ViewShopServicesProps {
  shop: Shop;
  onBack: () => void;
  onBookService?: (service: Service) => void;
}

export const ViewShopServices = ({ shop, onBack, onBookService }: ViewShopServicesProps) => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchServices();
  }, [shop.id]);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('shop_id', shop.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error('Error fetching services:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch services",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = (service: Service) => {
    setSelectedService(service);
    setBookingDialogOpen(true);
  };

  const handleBookingCreated = () => {
    // Optionally refresh services or show success message
    toast({
      title: "Booking Successful!",
      description: "Your booking has been confirmed. You will receive a confirmation soon.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Shops
        </Button>
      </div>

      {/* Shop Details Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-6">
            {shop.image_url && (
              <div className="w-full md:w-48 h-32 rounded-lg overflow-hidden flex-shrink-0">
                <img
                  src={shop.image_url}
                  alt={shop.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-2">
                <CardTitle className="text-2xl">{shop.name}</CardTitle>
                {shop.average_rating && shop.average_rating > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">{shop.average_rating}</span>
                  </div>
                )}
              </div>
              
              {shop.description && (
                <CardDescription className="mb-4 text-base">
                  {shop.description}
                </CardDescription>
              )}

              <div className="grid gap-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{shop.address}, {shop.city}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{shop.phone}</span>
                </div>
                {shop.email && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span>{shop.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Services Section */}
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-4">
          Available Services
        </h2>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground mt-4">Loading services...</p>
          </div>
        ) : services.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Services Available</h3>
              <p className="text-muted-foreground">
                This shop doesn't have any active services at the moment.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Card key={service.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{service.name}</CardTitle>
                    <Badge variant="default" className="ml-2">
                      Active
                    </Badge>
                  </div>
                  {service.description && (
                    <CardDescription className="mt-2">
                      {service.description}
                    </CardDescription>
                  )}
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        <span className="font-semibold text-lg text-green-600">
                          ₦{service.price}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm">
                          {service.duration_hours}h
                        </span>
                      </div>
                    </div>

                    <Button 
                      className="w-full" 
                      onClick={() => handleBookService(service)}
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      Book This Service
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Booking Dialog */}
      {selectedService && (
        <BookServiceDialog
          open={bookingDialogOpen}
          onOpenChange={setBookingDialogOpen}
          service={{
            ...selectedService,
            shop_id: shop.id,
          }}
          shop={shop}
          onBookingCreated={handleBookingCreated}
        />
      )}
    </div>
  );
};