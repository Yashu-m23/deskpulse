import { Navigate, Route, Routes } from 'react-router-dom';

import { AgentLayout } from '@/layouts/AgentLayout';
import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import {
  Demo,
  AgentTicketDetail,
  AgentTickets,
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
    <Route path="/agent" element={<AgentLayout />}>
      <Route index element={<AgentTickets />} />
      <Route path="tickets" element={<AgentTickets />} />
      <Route path="tickets/:ticketId" element={<AgentTicketDetail />} />
    </Route>
    <Route path="/agents" element={<Navigate to="/agent/tickets" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
