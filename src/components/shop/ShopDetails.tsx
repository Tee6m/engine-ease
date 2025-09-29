import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, MapPin, Phone, Mail } from 'lucide-react';

interface Shop {
  id: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  phone: string;
  email: string | null;
  is_active: boolean;
}

interface ShopDetailsProps {
  shop: Shop;
}

export const ShopDetails = ({ shop }: ShopDetailsProps) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Building2 className="h-5 w-5" />
            <CardTitle>{shop.name}</CardTitle>
          </div>
          <Badge variant={shop.is_active ? "default" : "secondary"}>
            {shop.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        {shop.description && (
          <CardDescription>{shop.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{shop.address}</p>
              <p className="text-xs text-muted-foreground">{shop.city}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm">{shop.phone}</p>
          </div>
          {shop.email && (
            <div className="flex items-center space-x-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm">{shop.email}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};