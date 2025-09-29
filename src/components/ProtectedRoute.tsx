import { ReactNode, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: string | string[];
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, userRole, loading } = useAuth();
  const [grace, setGrace] = useState(true);
  const [verifying, setVerifying] = useState(false);

  // Short grace window to avoid false redirects during token refresh
  useEffect(() => {
    if (loading) return; // wait for initial load
    if (!user) {
      const token = localStorage.getItem('sb-qqtruohqxkqjqqcpqpzx-auth-token');
      if (token) {
        const t = setTimeout(() => setGrace(false), 4000);
        return () => clearTimeout(t);
      } else {
        setGrace(false);
      }
    } else {
      setGrace(false);
    }
  }, [user, loading]);

  // Final verification before redirecting to /auth
  useEffect(() => {
    if (loading || user) return;
    const token = localStorage.getItem('sb-qqtruohqxkqjqqcpqpzx-auth-token');
    if (!token) return; // nothing to verify

    let isMounted = true;
    setVerifying(true);
    supabase.auth.getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        // If there is a session, extend grace period to allow context to update
        if (data.session) {
          setGrace(true);
          setTimeout(() => setGrace(false), 4000);
        }
      })
      .finally(() => {
        if (isMounted) setVerifying(false);
      });

    return () => { isMounted = false; };
  }, [user, loading]);

if (loading || verifying || (grace && !user)) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );
}

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (requiredRole) {
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (userRole && !allowedRoles.includes(userRole)) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;