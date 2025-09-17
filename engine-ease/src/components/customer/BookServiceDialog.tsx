import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, DollarSign, MapPin, Loader2 } from 'lucide-react';

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_hours: number;
  shop_id: string;
}

interface Shop {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
}

interface BookServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service: Service;
  shop: Shop;
  onBookingCreated: () => void;
}

export const BookServiceDialog = ({ 
  open, 
  onOpenChange, 
  service, 
  shop, 
  onBookingCreated 
}: BookServiceDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    booking_date: '',
    booking_time: '',
    notes: '',
  });

  // Calculate minimum date (today)
  const today = new Date().toISOString().split('T')[0];
  
  // Calculate minimum time if booking for today
  const isToday = formData.booking_date === today;
  const currentTime = new Date().toTimeString().slice(0, 5);
  const minTime = isToday ? currentTime : '09:00';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication Required",
        description: "Please log in to book a service.",
      });
      return;
    }

    if (!formData.booking_date || !formData.booking_time) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please select both date and time for your booking.",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('bookings')
        .insert({
          service_id: service.id,
          shop_id: shop.id,
          customer_id: user.id,
          booking_date: formData.booking_date,
          booking_time: formData.booking_time,
          total_price: service.price,
          notes: formData.notes || null,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: "Booking Confirmed!",
        description: `Your booking for ${service.name} has been submitted successfully.`,
      });

      // Reset form
      setFormData({
        booking_date: '',
        booking_time: '',
        notes: '',
      });

      onBookingCreated();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error creating booking:', error);
      toast({
        variant: "destructive",
        title: "Booking Failed",
        description: error.message || "Failed to create booking. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Book Service</DialogTitle>
          <DialogDescription>
            Schedule your appointment for {service.name}
          </DialogDescription>
        </DialogHeader>

        {/* Service Summary */}
        <div className="border rounded-lg p-4 bg-muted/50">
          <h3 className="font-semibold text-lg mb-2">{service.name}</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{shop.name} - {shop.city}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>{service.duration_hours} hour{service.duration_hours !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              <span className="font-semibold text-foreground">₦{service.price}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="booking_date">Date</Label>
              <Input
                id="booking_date"
                type="date"
                min={today}
                value={formData.booking_date}
                onChange={(e) => setFormData({ ...formData, booking_date: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="booking_time">Time</Label>
              <Input
                id="booking_time"
                type="time"
                min={minTime}
                value={formData.booking_time}
                onChange={(e) => setFormData({ ...formData, booking_time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Special Requests (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any special requests or notes for your appointment..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Booking...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Confirm Booking
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};