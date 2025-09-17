import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, User, Phone, CheckCircle, XCircle, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';

interface Booking {
  id: string;
  booking_date: string;
  booking_time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'in_progress';
  total_price: number;
  notes: string | null;
  booking_code: string | null;
  customer_id: string;
  service_id: string;
  services: {
    name: string;
    duration_hours: number;
  };
  profiles: {
    full_name: string;
    phone: string | null;
  };
}

interface BookingsManagementProps {
  shopId: string;
  refreshTrigger: number;
}

const BookingsManagement = ({ shopId, refreshTrigger }: BookingsManagementProps) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingBooking, setUpdatingBooking] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const { data, error } = await supabase
          .from('bookings')
          .select(`
            *,
            services!inner(name, duration_hours),
            profiles!bookings_customer_id_fkey(full_name, phone)
          `)
          .eq('shop_id', shopId)
          .order('booking_date', { ascending: false })
          .order('booking_time', { ascending: false });

        if (error) throw error;
        setBookings(data || []);
      } catch (error) {
        console.error('Error fetching bookings:', error);
        toast({
          title: "Error",
          description: "Failed to load bookings. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [shopId, refreshTrigger]);

  const handleStatusUpdate = async (bookingId: string, newStatus: 'confirmed' | 'completed' | 'cancelled') => {
    setUpdatingBooking(bookingId);
    
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Booking ${newStatus} successfully${newStatus === 'completed' ? '. Booking code generated for customer rating.' : '.'}`,
      });

      // Refetch bookings to get the updated booking code
      const { data: updatedBookings } = await supabase
        .from('bookings')
        .select(`
          *,
          services!inner(name, duration_hours),
          profiles!bookings_customer_id_fkey(full_name, phone)
        `)
        .eq('shop_id', shopId)
        .order('booking_date', { ascending: false })
        .order('booking_time', { ascending: false });

      if (updatedBookings) {
        setBookings(updatedBookings);
      }
    } catch (error) {
      console.error('Error updating booking:', error);
      toast({
        title: "Error",
        description: "Failed to update booking status. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingBooking(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: 'secondary' as const, label: 'Pending' },
      confirmed: { variant: 'default' as const, label: 'Confirmed' },
      completed: { variant: 'default' as const, label: 'Completed' },
      cancelled: { variant: 'destructive' as const, label: 'Cancelled' },
      in_progress: { variant: 'default' as const, label: 'In Progress' },
    };

    return variants[status as keyof typeof variants] || variants.pending;
  };

  const handleBookingClick = (booking: Booking) => {
    setSelectedBooking(booking);
    setDetailsModalOpen(true);
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'MMM dd, yyyy');
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bookings Management</CardTitle>
          <CardDescription>View and manage your shop's bookings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading bookings...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bookings Management</CardTitle>
        <CardDescription>View and manage your shop's bookings</CardDescription>
      </CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No bookings found for your shop.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((booking) => {
                  const statusInfo = getStatusBadge(booking.status);
                  
                  return (
                    <TableRow key={booking.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleBookingClick(booking)}>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{booking.profiles.full_name}</span>
                          </div>
                          {booking.profiles.phone && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              <span>{booking.profiles.phone}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium">{booking.services.name}</div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{booking.services.duration_hours}h duration</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span>{formatDate(booking.booking_date)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{booking.booking_time}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-green-600">₦{booking.total_price}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>
                          {statusInfo.label}
                        </Badge>
                        {booking.booking_code && booking.status === 'completed' && (
                          <div className="text-xs text-muted-foreground mt-1">
                            Code: {booking.booking_code}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                          {booking.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleStatusUpdate(booking.id, 'completed')}
                              disabled={updatingBooking === booking.id}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Complete
                            </Button>
                          )}
                          
                          {(booking.status === 'pending' || booking.status === 'confirmed') && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleStatusUpdate(booking.id, 'cancelled')}
                              disabled={updatingBooking === booking.id}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              Cancel
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Booking Details Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Booking Details</DialogTitle>
            <DialogDescription>
              View complete booking information and customer requests
            </DialogDescription>
          </DialogHeader>
          
          {selectedBooking && (
            <div className="space-y-6">
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-foreground mb-2">Customer Information</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedBooking.profiles.full_name}</span>
                    </div>
                    {selectedBooking.profiles.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedBooking.profiles.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold text-foreground mb-2">Service Details</h4>
                  <div className="space-y-2">
                    <p className="font-medium">{selectedBooking.services.name}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{selectedBooking.services.duration_hours}h duration</span>
                    </div>
                    <p className="font-semibold text-green-600">₦{selectedBooking.total_price}</p>
                  </div>
                </div>
              </div>

              {/* Appointment Info */}
              <div>
                <h4 className="font-semibold text-foreground mb-2">Appointment Schedule</h4>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{formatDate(selectedBooking.booking_date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedBooking.booking_time}</span>
                  </div>
                  <Badge className={getStatusBadge(selectedBooking.status).variant}>
                    {getStatusBadge(selectedBooking.status).label}
                  </Badge>
                </div>
              </div>

              {/* Special Requests */}
              <div>
                <h4 className="font-semibold text-foreground mb-2">Customer Special Requests</h4>
                {selectedBooking.notes ? (
                  <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-200">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-blue-900 mb-1">Customer wrote:</p>
                        <p className="text-blue-800">"{selectedBooking.notes}"</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <p className="text-muted-foreground italic">No special requests from customer</p>
                  </div>
                )}
              </div>

              {/* Booking Code (if completed) */}
              {selectedBooking.booking_code && (
                <div>
                  <h4 className="font-semibold text-foreground mb-2">Booking Code</h4>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700 mb-1">Generated for customer rating:</p>
                    <p className="font-mono font-bold text-green-800 text-lg">{selectedBooking.booking_code}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default BookingsManagement;