import React from 'react';
import { Routes, Route } from 'react-router-dom';
import PublicRoute from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Pages
import App from '../App';
import Login from '../pages/auth/Login';
import RegisterCustomer from '../pages/auth/RegisterCustomer';
import RegisterMechanic from '../pages/auth/RegisterMechanic';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Role Dashboards, Profile & History Pages
import CustomerDashboard from '../pages/customer/Dashboard';
import CustomerProfile from '../pages/customer/Profile';
import CustomerHistory from '../pages/customer/History';

import MechanicDashboard from '../pages/mechanic/Dashboard';
import MechanicProfile from '../pages/mechanic/Profile';
import MechanicHistory from '../pages/mechanic/History';
import NidSubmit from '../pages/mechanic/NidSubmit';

import AdminDashboard from '../pages/admin/Dashboard';
import NidReview from '../pages/admin/NidReview';
import NotFound from '../pages/NotFound';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Landing Page */}
      <Route path="/" element={<App />} />

      {/* Public Only Auth Routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register/customer" element={<RegisterCustomer />} />
        <Route path="/register/mechanic" element={<RegisterMechanic />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Customer Only */}
        <Route element={<RoleRoute allow={['customer']} />}>
          <Route path="/customer" element={<CustomerDashboard />} />
          <Route path="/customer/profile" element={<CustomerProfile />} />
          <Route path="/customer/history" element={<CustomerHistory />} />
        </Route>

        {/* Mechanic Only */}
        <Route element={<RoleRoute allow={['mechanic']} />}>
          <Route path="/mechanic" element={<MechanicDashboard />} />
          <Route path="/mechanic/profile" element={<MechanicProfile />} />
          <Route path="/mechanic/history" element={<MechanicHistory />} />
          <Route path="/mechanic/nid" element={<NidSubmit />} />
        </Route>

        {/* Admin Only */}
        <Route element={<RoleRoute allow={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/nid/:id" element={<NidReview />} />
        </Route>
      </Route>

      {/* 404 Catch-all */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
