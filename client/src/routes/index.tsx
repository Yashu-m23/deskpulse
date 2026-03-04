import { Navigate, Route, Routes } from 'react-router-dom';

import { AgentLayout } from '@/layouts/AgentLayout';
import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import { LeadLayout } from '@/layouts/LeadLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ProfileLayout } from '@/layouts/ProfileLayout';
import {
  Demo,
  AgentTicketDetail,
  AgentTickets,
  AgentSatisfaction,
  EmployeeKb,
  EmployeeTicketCreate,
  EmployeeTicketDetail,
  EmployeeTickets,
  EmployeeSurvey,
  Home,
  Showcase,
  SignIn,
  SignUp,
  SignUpSuccess,
  Profile,
  LeadTickets,
  LeadTicketDetail,
  LeadOnCall,
  LeadSatisfaction,
  AdminAssets,
  AdminAssetDetail,
  AdminKb,
  AdminKbEditor,
  AdminSlaPolicies,
  AdminDashboard,
  AdminSatisfaction,
} from '@/pages';

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Showcase />} />
    <Route path="/home" element={<Home />} />
    <Route path="/sign-in" element={<SignIn />} />
    <Route path="/signup" element={<SignUp />} />
    <Route path="/signup-success" element={<SignUpSuccess />} />
    <Route path="/profile" element={<ProfileLayout />}>
      <Route index element={<Profile />} />
    </Route>
    <Route path="/demo" element={<Demo />} />
    <Route path="/employee" element={<EmployeeLayout />}>
      <Route index element={<EmployeeTickets />} />
      <Route path="tickets" element={<EmployeeTickets />} />
      <Route path="tickets/new" element={<EmployeeTicketCreate />} />
      <Route path="tickets/:ticketId" element={<EmployeeTicketDetail />} />
      <Route path="surveys/:ticketId" element={<EmployeeSurvey />} />
      <Route path="kb" element={<EmployeeKb />} />
    </Route>
    <Route path="/agent" element={<AgentLayout />}>
      <Route index element={<AgentTickets />} />
      <Route path="tickets" element={<AgentTickets />} />
      <Route path="tickets/:ticketId" element={<AgentTicketDetail />} />
      <Route path="satisfaction" element={<AgentSatisfaction />} />
    </Route>
    <Route path="/lead" element={<LeadLayout />}>
      <Route index element={<Navigate to="/lead/tickets" replace />} />
      <Route path="tickets" element={<LeadTickets />} />
      <Route path="tickets/:ticketId" element={<LeadTicketDetail />} />
      <Route path="on-call" element={<LeadOnCall />} />
      <Route path="satisfaction" element={<LeadSatisfaction />} />
    </Route>
    <Route path="/admin" element={<AdminLayout />}>
      <Route index element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="assets" element={<AdminAssets />} />
      <Route path="assets/:assetId" element={<AdminAssetDetail />} />
      <Route path="kb" element={<AdminKb />} />
      <Route path="kb/new" element={<AdminKbEditor />} />
      <Route path="kb/:articleId" element={<AdminKbEditor />} />
      <Route path="sla-policies" element={<AdminSlaPolicies />} />
      <Route path="satisfaction" element={<AdminSatisfaction />} />
    </Route>
    <Route path="/agents" element={<Navigate to="/agent/tickets" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
