import { Outlet, Navigate } from 'react-router-dom';
import { Content, Header, HeaderName } from '@carbon/react';

import { useAuthStore } from '@/stores/authStore';

import './ProfileLayout.scss';

export const ProfileLayout = () => {
  const token = useAuthStore(state => state.token);
  const activeRole = useAuthStore(state => state.activeRole);

  if (!token) {
    return <Navigate to="/sign-in" replace />;
  }

  if (!activeRole) {
    return <div className="profile-layout__auth">Loading your profile...</div>;
  }

  return (
    <div className="profile-layout">
      <Header aria-label="DeskPulse">
        <HeaderName prefix="" href="/">
          DeskPulse
        </HeaderName>
      </Header>
      <Content id="main-content" className="profile-layout__content">
        <Outlet />
      </Content>
    </div>
  );
};
