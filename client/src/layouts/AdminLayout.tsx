import { useMemo } from 'react';
import { NavLink, Outlet, useLocation, Navigate, useNavigate } from 'react-router-dom';
import {
  Content,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderName,
  SideNav,
  SideNavItems,
  SideNavLink,
} from '@carbon/react';
import {
  Book,
  Dashboard,
  FaceSatisfied,
  InventoryManagement,
  Time,
  UserAvatar,
} from '@carbon/icons-react';

import { useAuthStore } from '@/stores/authStore';

import './AdminLayout.scss';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: Dashboard },
  { label: 'Assets', to: '/admin/assets', icon: InventoryManagement },
  { label: 'Knowledge Base', to: '/admin/kb', icon: Book },
  { label: 'SLA Policies', to: '/admin/sla-policies', icon: Time },
  { label: 'Satisfaction', to: '/admin/satisfaction', icon: FaceSatisfied },
];

export const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeRole = useAuthStore(state => state.activeRole);
  const token = useAuthStore(state => state.token);

  const activePath = useMemo(() => location.pathname, [location.pathname]);

  if (!token) {
    return <Navigate to="/sign-in" replace />;
  }

  if (!activeRole) {
    return <div className="admin-layout__auth">Loading your profile...</div>;
  }

  if (activeRole !== 'IT_ADMIN') {
    return <div className="admin-layout__auth">Access denied for this role.</div>;
  }

  return (
    <div className="admin-layout">
      <Header aria-label="DeskPulse">
        <HeaderName prefix="" href="/">
          DeskPulse
        </HeaderName>
        <HeaderGlobalBar>
          <HeaderGlobalAction
            aria-label="Profile"
            onClick={() => navigate('/profile')}
            tooltipAlignment="end"
          >
            <UserAvatar size={24} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>

      <SideNav aria-label="IT admin navigation" expanded>
        <SideNavItems>
          {NAV_ITEMS.map(item => (
            <SideNavLink
              key={item.to}
              as={NavLink}
              to={item.to}
              renderIcon={item.icon}
              isActive={activePath === item.to || activePath.startsWith(`${item.to}/`)}
            >
              {item.label}
            </SideNavLink>
          ))}
        </SideNavItems>
      </SideNav>

      <Content id="main-content" className="admin-layout__content">
        <Outlet />
      </Content>
    </div>
  );
};
