import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, X } from 'lucide-react';

interface CreateShopDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShopCreated: () => void;
}

interface ShopOwner {
  user_id: string;
  full_name: string;
  phone: string | null;
}

export const CreateShopDialog = ({ open, onOpenChange, onShopCreated }: CreateShopDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [shopOwners, setShopOwners] = useState<ShopOwner[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    owner_id: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchShopOwners();
    }
  }, [open]);

  const fetchShopOwners = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, phone')
        .eq('role', 'shop_owner');

      if (error) throw error;
      setShopOwners(data || []);
    } catch (error) {
      console.error('Error fetching shop owners:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch shop owners",
      });
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const uploadImage = async (shopId: string): Promise<string | null> => {
    if (!selectedImage) return null;

    try {
      const fileExt = selectedImage.name.split('.').pop();
      const fileName = `${shopId}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from('shop-images')
        .upload(filePath, selectedImage, {
          upsert: true
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('shop-images')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: shopData, error } = await supabase
        .from('shops')
        .insert({
          name: formData.name,
          description: formData.description,
          address: formData.address,
          city: formData.city,
          phone: formData.phone,
          email: formData.email,
          owner_id: formData.owner_id,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      // Upload image if selected
      let imageUrl = null;
      if (selectedImage && shopData) {
        imageUrl = await uploadImage(shopData.id);
        if (imageUrl) {
          const { error: updateError } = await supabase
            .from('shops')
            .update({ image_url: imageUrl })
            .eq('id', shopData.id);
          
          if (updateError) {
            console.error('Error updating shop with image URL:', updateError);
          }
        }
      }

      toast({
        title: "Shop Created",
        description: "Shop has been created successfully",
      });

      setFormData({
        name: '',
        description: '',
        address: '',
        city: '',
        phone: '',
        email: '',
        owner_id: '',
      });
      setSelectedImage(null);
      setImagePreview(null);

      onShopCreated();
    } catch (error: any) {
      console.error('Error creating shop:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create shop",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Shop</DialogTitle>
          <DialogDescription>
            Create a new shop and assign it to a shop owner
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Shop Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Shop Image</Label>
            <div className="space-y-2">
              {imagePreview ? (
                <div className="relative">
                  <img 
                    src={imagePreview} 
                    alt="Shop preview" 
                    className="w-full h-32 object-cover rounded-md"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={removeImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-md p-4">
                  <div className="text-center">
                    <Upload className="mx-auto h-8 w-8 text-gray-400" />
                    <div className="mt-2">
                      <Label htmlFor="image-upload" className="cursor-pointer">
                        <span className="text-sm text-muted-foreground">
                          Click to upload shop image
                        </span>
                      </Label>
                      <Input
                        id="image-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="owner">Shop Owner</Label>
            <Select value={formData.owner_id} onValueChange={(value) => setFormData({ ...formData, owner_id: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select a shop owner" />
              </SelectTrigger>
              <SelectContent>
                {shopOwners.map((owner) => (
                  <SelectItem key={owner.user_id} value={owner.user_id}>
                    {owner.full_name} {owner.phone && `(${owner.phone})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Shop'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};