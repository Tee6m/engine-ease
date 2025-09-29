import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface RateServiceDialogProps {
  booking: {
    id: string;
    booking_code: string;
    shop_id: string;
    services: {
      name: string;
    };
    shops: {
      name: string;
    };
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRatingSubmitted: () => void;
}

export const RateServiceDialog = ({ booking, open, onOpenChange, onRatingSubmitted }: RateServiceDialogProps) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [review, setReview] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || rating === 0) {
      toast({
        title: "Error",
        description: "Please select a rating and enter your booking code.",
        variant: "destructive",
      });
      return;
    }

    if (bookingCode.toLowerCase() !== booking.booking_code.toLowerCase()) {
      toast({
        title: "Error",
        description: "Invalid booking code. Please check your booking code.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Check if rating already exists for this booking
      const { data: existingRating } = await supabase
        .from('ratings')
        .select('id')
        .eq('booking_id', booking.id)
        .single();

      if (existingRating) {
        toast({
          title: "Error",
          description: "You have already rated this service.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Submit the rating
      const { error } = await supabase
        .from('ratings')
        .insert({
          booking_id: booking.id,
          shop_id: booking.shop_id,
          customer_id: (await supabase.auth.getUser()).data.user?.id,
          rating,
          review: review.trim() || null,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Thank you for your rating!",
      });

      // Reset form
      setRating(0);
      setReview('');
      setBookingCode('');
      onRatingSubmitted();
      onOpenChange(false);
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast({
        title: "Error",
        description: "Failed to submit rating. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          className="focus:outline-none"
          onMouseEnter={() => setHoveredRating(i)}
          onMouseLeave={() => setHoveredRating(0)}
          onClick={() => setRating(i)}
        >
          <Star
            className={`h-8 w-8 transition-colors ${
              i <= (hoveredRating || rating)
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300 hover:text-yellow-200'
            }`}
          />
        </button>
      );
    }
    return stars;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Rate Your Service</DialogTitle>
          <DialogDescription>
            Please rate your experience with {booking?.services.name} at {booking?.shops.name}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="booking-code">Booking Code</Label>
            <Input
              id="booking-code"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              placeholder="Enter your booking code"
              required
            />
            <p className="text-xs text-muted-foreground">
              You can find your booking code in your completed booking details.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="flex gap-1 py-2">
              {renderStars()}
            </div>
            {rating > 0 && (
              <p className="text-sm text-muted-foreground">
                {rating} out of 5 stars
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="review">Review (Optional)</Label>
            <Textarea
              id="review"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Share your experience with this service..."
              rows={4}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || rating === 0}>
              {loading ? "Submitting..." : "Submit Rating"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};