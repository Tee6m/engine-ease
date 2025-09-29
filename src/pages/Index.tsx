import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Car } from 'lucide-react';

const Index = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center max-w-md mx-auto px-4">
        <div className="flex items-center justify-center mb-8">
          <Car className="h-12 w-12 text-primary mr-3" />
          <h1 className="text-4xl font-bold text-primary">CarBook</h1>
        </div>
        <p className="text-xl text-muted-foreground mb-8">
          Your one-stop platform for car service bookings
        </p>
        <div className="space-y-4">
          <Button asChild size="lg" className="w-full">
            <a href="/auth">Get Started</a>
          </Button>
          <p className="text-sm text-muted-foreground">
            Join thousands of customers and service providers
          </p>
        </div>
      </div>
    </div>
  );
};

export default Index;
