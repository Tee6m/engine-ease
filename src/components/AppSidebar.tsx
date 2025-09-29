import { useLocation } from 'react-router-dom';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { 
  LayoutDashboard, 
  Building2, 
  Calendar, 
  Users, 
  Settings,
  Car,
  Star,
  Wrench
} from 'lucide-react';

const getNavigationItems = (userRole: string | null) => {
  const baseItems = [
    { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  ];

  if (userRole === 'admin') {
    return [
      ...baseItems,
      { title: 'Shops', url: '/admin/shops', icon: Building2 },
      { title: 'Bookings', url: '/admin/bookings', icon: Calendar },
      { title: 'Users', url: '/admin/users', icon: Users },
      { title: 'Settings', url: '/admin/settings', icon: Settings },
    ];
  }

  if (userRole === 'shop_owner') {
    return [
      ...baseItems,
      { title: 'My Shop', url: '/shop', icon: Building2 },
      { title: 'Services', url: '/shop/services', icon: Wrench },
      { title: 'Bookings', url: '/shop/bookings', icon: Calendar },
      { title: 'Reviews', url: '/shop/reviews', icon: Star },
      { title: 'Settings', url: '/shop/settings', icon: Settings },
    ];
  }

  if (userRole === 'customer') {
    return [
      ...baseItems,
      { title: 'Browse Shops', url: '/shops', icon: Building2 },
      { title: 'My Bookings', url: '/bookings', icon: Calendar },
      { title: 'Book Service', url: '/book', icon: Car },
      { title: 'Settings', url: '/settings', icon: Settings },
    ];
  }

  return baseItems;
};

export function AppSidebar() {
  const { state } = useSidebar();
  const { userRole } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  const navigationItems = getNavigationItems(userRole);
  
  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return currentPath === '/dashboard';
    }
    return currentPath.startsWith(path);
  };

  const getNavClass = (path: string) => {
    return isActive(path) 
      ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' 
      : 'hover:bg-sidebar-accent/50';
  };

  const isCollapsed = state === 'collapsed';

  return (
    <Sidebar className={isCollapsed ? 'w-14' : 'w-60'} collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end={item.url === '/dashboard'}
                      className={getNavClass(item.url)}
                    >
                      <item.icon className="h-4 w-4" />
                      {!isCollapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}