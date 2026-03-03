import { Navigate, Route, Routes } from 'react-router-dom';

import { Demo, Home, Showcase, SignIn, SignUp, SignUpSuccess } from '@/pages';

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Showcase />} />
    <Route path="/home" element={<Home />} />
    <Route path="/sign-in" element={<SignIn />} />
    <Route path="/signup" element={<SignUp />} />
    <Route path="/signup-success" element={<SignUpSuccess />} />
    <Route path="/demo" element={<Demo />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
