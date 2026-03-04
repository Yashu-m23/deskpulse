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
import { Calendar, FaceSatisfied, Ticket, UserAvatar } from '@carbon/icons-react';

import { useAuthStore } from '@/stores/authStore';

import './LeadLayout.scss';

const NAV_ITEMS = [
  { label: 'Team tickets', to: '/lead/tickets', icon: Ticket },
  { label: 'On-call schedule', to: '/lead/on-call', icon: Calendar },
  { label: 'Satisfaction', to: '/lead/satisfaction', icon: FaceSatisfied },
];

export const LeadLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeRole = useAuthStore(state => state.activeRole);
  const token = useAuthStore(state => state.token);

  const activePath = useMemo(() => location.pathname, [location.pathname]);

  if (!token) {
    return <Navigate to="/sign-in" replace />;
  }

  if (!activeRole) {
    return <div className="lead-layout__auth">Loading your profile...</div>;
  }

  if (activeRole !== 'TEAM_LEAD') {
    return <div className="lead-layout__auth">Access denied for this role.</div>;
  }

  return (
    <div className="lead-layout">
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

      <SideNav aria-label="Team lead navigation" expanded>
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

      <Content id="main-content" className="lead-layout__content">
        <Outlet />
      </Content>
    </div>
  );
};
