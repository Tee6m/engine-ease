-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('admin', 'shop_owner', 'customer');

-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled');

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create shops table
CREATE TABLE public.shops (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create services table
CREATE TABLE public.services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  duration_hours INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  booking_time TIME NOT NULL,
  status booking_status NOT NULL DEFAULT 'pending',
  booking_code TEXT UNIQUE,
  notes TEXT,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ratings table
CREATE TABLE public.ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create storage bucket for shop images
INSERT INTO storage.buckets (id, name, public) VALUES ('shop-images', 'shop-images', true);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Create function to get current user role
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Create function to generate booking code
CREATE OR REPLACE FUNCTION public.generate_booking_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'BK' || UPPER(SUBSTR(MD5(RANDOM()::TEXT), 1, 8));
END;
$$ LANGUAGE plpgsql;

-- RLS Policies for profiles table
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can update any profile" ON public.profiles FOR UPDATE USING (public.get_current_user_role() = 'admin');

-- RLS Policies for shops table
CREATE POLICY "Everyone can view active shops" ON public.shops FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can view all shops" ON public.shops FOR SELECT USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can view their own shops" ON public.shops FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Admins can insert shops" ON public.shops FOR INSERT WITH CHECK (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can insert their own shop" ON public.shops FOR INSERT WITH CHECK (auth.uid() = owner_id AND public.get_current_user_role() = 'shop_owner');
CREATE POLICY "Admins can update any shop" ON public.shops FOR UPDATE USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can update their own shop" ON public.shops FOR UPDATE USING (auth.uid() = owner_id AND public.get_current_user_role() = 'shop_owner');
CREATE POLICY "Admins can delete any shop" ON public.shops FOR DELETE USING (public.get_current_user_role() = 'admin');

-- RLS Policies for services table
CREATE POLICY "Everyone can view active services" ON public.services FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can view all services" ON public.services FOR SELECT USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can view their own services" ON public.services FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = services.shop_id AND shops.owner_id = auth.uid())
);
CREATE POLICY "Admins can insert services" ON public.services FOR INSERT WITH CHECK (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can insert services for their shop" ON public.services FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = services.shop_id AND shops.owner_id = auth.uid())
);
CREATE POLICY "Admins can update any service" ON public.services FOR UPDATE USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can update their own services" ON public.services FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = services.shop_id AND shops.owner_id = auth.uid())
);
CREATE POLICY "Admins can delete any service" ON public.services FOR DELETE USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Shop owners can delete their own services" ON public.services FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = services.shop_id AND shops.owner_id = auth.uid())
);

-- RLS Policies for bookings table
CREATE POLICY "Customers can view their own bookings" ON public.bookings FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "Shop owners can view bookings for their shop" ON public.bookings FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = bookings.shop_id AND shops.owner_id = auth.uid())
);
CREATE POLICY "Admins can view all bookings" ON public.bookings FOR SELECT USING (public.get_current_user_role() = 'admin');
CREATE POLICY "Customers can insert their own bookings" ON public.bookings FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Customers can update their own bookings" ON public.bookings FOR UPDATE USING (auth.uid() = customer_id);
CREATE POLICY "Shop owners can update bookings for their shop" ON public.bookings FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.shops WHERE shops.id = bookings.shop_id AND shops.owner_id = auth.uid())
);
CREATE POLICY "Admins can update any booking" ON public.bookings FOR UPDATE USING (public.get_current_user_role() = 'admin');

-- RLS Policies for ratings table
CREATE POLICY "Everyone can view ratings" ON public.ratings FOR SELECT USING (true);
CREATE POLICY "Customers can insert ratings with valid booking code" ON public.ratings FOR INSERT WITH CHECK (
  auth.uid() = customer_id AND 
  EXISTS (
    SELECT 1 FROM public.bookings 
    WHERE bookings.id = ratings.booking_id 
    AND bookings.customer_id = auth.uid() 
    AND bookings.status = 'completed'
    AND bookings.booking_code IS NOT NULL
  )
);
CREATE POLICY "Customers can update their own ratings" ON public.ratings FOR UPDATE USING (auth.uid() = customer_id);
CREATE POLICY "Admins can delete any rating" ON public.ratings FOR DELETE USING (public.get_current_user_role() = 'admin');

-- Storage policies for shop images
CREATE POLICY "Anyone can view shop images" ON storage.objects FOR SELECT USING (bucket_id = 'shop-images');
CREATE POLICY "Shop owners can upload images" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'shop-images' AND 
  (public.get_current_user_role() = 'shop_owner' OR public.get_current_user_role() = 'admin')
);
CREATE POLICY "Shop owners can update their images" ON storage.objects FOR UPDATE USING (
  bucket_id = 'shop-images' AND 
  (public.get_current_user_role() = 'shop_owner' OR public.get_current_user_role() = 'admin')
);
CREATE POLICY "Shop owners can delete their images" ON storage.objects FOR DELETE USING (
  bucket_id = 'shop-images' AND 
  (public.get_current_user_role() = 'shop_owner' OR public.get_current_user_role() = 'admin')
);

-- Create trigger function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for auto-updating timestamps
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_shops_updated_at BEFORE UPDATE ON public.shops FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger function to auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'customer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create trigger function to generate booking code when status changes to completed
CREATE OR REPLACE FUNCTION public.handle_booking_completion()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' AND NEW.booking_code IS NULL THEN
    NEW.booking_code = public.generate_booking_code();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for booking completion
CREATE TRIGGER on_booking_completed
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.handle_booking_completion();

-- Create indexes for better performance
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_shops_owner_id ON public.shops(owner_id);
CREATE INDEX idx_shops_city ON public.shops(city);
CREATE INDEX idx_services_shop_id ON public.services(shop_id);
CREATE INDEX idx_bookings_customer_id ON public.bookings(customer_id);
CREATE INDEX idx_bookings_shop_id ON public.bookings(shop_id);
CREATE INDEX idx_bookings_booking_date ON public.bookings(booking_date);
CREATE INDEX idx_bookings_status ON public.bookings(status);
CREATE INDEX idx_bookings_booking_code ON public.bookings(booking_code);
CREATE INDEX idx_ratings_booking_id ON public.ratings(booking_id);
CREATE INDEX idx_ratings_shop_id ON public.ratings(shop_id);