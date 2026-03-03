import { Navigate, Route, Routes } from 'react-router-dom';

import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import {
  Demo,
  EmployeeTicketCreate,
  EmployeeTicketDetail,
  EmployeeTickets,
  Home,
  Showcase,
  SignIn,
  SignUp,
  SignUpSuccess,
} from '@/pages';

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Showcase />} />
    <Route path="/home" element={<Home />} />
    <Route path="/sign-in" element={<SignIn />} />
    <Route path="/signup" element={<SignUp />} />
    <Route path="/signup-success" element={<SignUpSuccess />} />
    <Route path="/demo" element={<Demo />} />
    <Route path="/employee" element={<EmployeeLayout />}>
      <Route index element={<EmployeeTickets />} />
      <Route path="tickets" element={<EmployeeTickets />} />
      <Route path="tickets/new" element={<EmployeeTicketCreate />} />
      <Route path="tickets/:ticketId" element={<EmployeeTicketDetail />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
