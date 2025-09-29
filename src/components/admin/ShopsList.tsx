import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Edit, Trash2, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { EditShopDialog } from './EditShopDialog';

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
  owner_name: string;
  services_count: number;
  average_rating: number;
  total_ratings: number;
}

interface ShopsListProps {
  refreshTrigger: number;
}

export const ShopsList = ({ refreshTrigger }: ShopsListProps) => {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [editShop, setEditShop] = useState<Shop | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchShops();
  }, [refreshTrigger]);

  const fetchShops = async () => {
    try {
      // First get shops with basic info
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
          is_active,
          profiles!shops_owner_id_fkey(full_name),
          services(count)
        `)
        .order('created_at', { ascending: false });

      if (shopsError) throw shopsError;

      // Get ratings for all shops
      const { data: ratingsData, error: ratingsError } = await supabase
        .from('ratings')
        .select('shop_id, rating');

      if (ratingsError) throw ratingsError;

      // Calculate ratings by shop
      const ratingsByShop = new Map();
      ratingsData?.forEach(rating => {
        if (!ratingsByShop.has(rating.shop_id)) {
          ratingsByShop.set(rating.shop_id, []);
        }
        ratingsByShop.get(rating.shop_id).push(rating.rating);
      });

      const shopsWithDetails = shopsData?.map(shop => {
        const shopRatings = ratingsByShop.get(shop.id) || [];
        const averageRating = shopRatings.length > 0 
          ? shopRatings.reduce((sum: number, rating: number) => sum + rating, 0) / shopRatings.length 
          : 0;

        return {
          id: shop.id,
          name: shop.name,
          description: shop.description,
          address: shop.address,
          city: shop.city,
          phone: shop.phone,
          email: shop.email,
          image_url: shop.image_url,
          is_active: shop.is_active,
          owner_name: shop.profiles?.full_name || 'Unknown',
          services_count: shop.services?.[0]?.count || 0,
          average_rating: Math.round(averageRating * 10) / 10,
          total_ratings: shopRatings.length,
        };
      }) || [];

      setShops(shopsWithDetails);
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

  const toggleShopStatus = async (shopId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('shops')
        .update({ is_active: !currentStatus })
        .eq('id', shopId);

      if (error) throw error;

      toast({
        title: "Shop Updated",
        description: `Shop ${!currentStatus ? 'activated' : 'deactivated'} successfully`,
      });

      fetchShops();
    } catch (error) {
      console.error('Error updating shop:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update shop status",
      });
    }
  };

  const handleEditShop = (shop: Shop) => {
    setEditShop(shop);
    setEditDialogOpen(true);
  };

  const handleShopUpdated = () => {
    fetchShops();
  };

  const deleteShop = async (shopId: string) => {
    if (!confirm('Are you sure you want to delete this shop? This action cannot be undone.')) return;

    try {
      const { error } = await supabase
        .from('shops')
        .delete()
        .eq('id', shopId);

      if (error) throw error;

      toast({
        title: "Shop Deleted",
        description: "Shop has been deleted successfully",
      });

      fetchShops();
    } catch (error) {
      console.error('Error deleting shop:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete shop",
      });
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <div key={i} className="relative">
            <Star className="h-3 w-3 text-gray-300" />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            </div>
          </div>
        );
      } else {
        stars.push(
          <Star key={i} className="h-3 w-3 text-gray-300" />
        );
      }
    }

    return <div className="flex gap-0.5">{stars}</div>;
  };

  if (loading) {
    return <div className="text-center py-4">Loading shops...</div>;
  }

  if (shops.length === 0) {
    return <div className="text-center py-4 text-muted-foreground">No shops found</div>;
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Shop</TableHead>
            <TableHead>Owner</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Services</TableHead>
            <TableHead>Rating</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shops.map((shop) => (
            <TableRow key={shop.id}>
              <TableCell>
                <div className="flex items-center space-x-3">
                  {shop.image_url ? (
                    <img 
                      src={shop.image_url} 
                      alt={shop.name}
                      className="w-12 h-12 rounded-md object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">No image</span>
                    </div>
                  )}
                  <div>
                    <div className="font-medium">{shop.name}</div>
                    {shop.description && (
                      <div className="text-sm text-muted-foreground truncate max-w-xs">
                        {shop.description}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>{shop.owner_name}</TableCell>
              <TableCell>
                <div>
                  <div className="text-sm">{shop.city}</div>
                  <div className="text-xs text-muted-foreground">{shop.phone}</div>
                </div>
              </TableCell>
              <TableCell>{shop.services_count}</TableCell>
              <TableCell>
                {shop.total_ratings > 0 ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {renderStars(shop.average_rating)}
                      <span className="text-sm font-medium">
                        {shop.average_rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {shop.total_ratings} review{shop.total_ratings !== 1 ? 's' : ''}
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="text-sm text-muted-foreground">No ratings</div>
                    <div className="flex justify-center mt-1">
                      {renderStars(0)}
                    </div>
                  </div>
                )}
              </TableCell>
              <TableCell>
                <Badge 
                  variant={shop.is_active ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => toggleShopStatus(shop.id, shop.is_active)}
                >
                  {shop.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleEditShop(shop)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-destructive"
                    onClick={() => deleteShop(shop.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      <EditShopDialog
        shop={editShop}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onShopUpdated={handleShopUpdated}
      />
    </div>
  );
};