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
import { FaceSatisfied, Ticket, UserAvatar } from '@carbon/icons-react';

import { useAuthStore } from '@/stores/authStore';

import './AgentLayout.scss';

const NAV_ITEMS = [
  { label: 'My queue', to: '/agent/tickets', icon: Ticket },
  { label: 'Satisfaction', to: '/agent/satisfaction', icon: FaceSatisfied },
];

export const AgentLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeRole = useAuthStore(state => state.activeRole);
  const token = useAuthStore(state => state.token);

  const activePath = useMemo(() => location.pathname, [location.pathname]);

  if (!token) {
    return <Navigate to="/sign-in" replace />;
  }

  if (!activeRole) {
    return <div className="agent-layout__auth">Loading your profile...</div>;
  }

  if (activeRole !== 'SUPPORT_AGENT') {
    return <div className="agent-layout__auth">Access denied for this role.</div>;
  }

  return (
    <div className="agent-layout">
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

      <SideNav aria-label="Agent navigation" expanded>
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

      <Content id="main-content" className="agent-layout__content">
        <Outlet />
      </Content>
    </div>
  );
};
