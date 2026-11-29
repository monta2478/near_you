import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicRoute from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Pages
import App from '../App';
import Login from '../pages/auth/Login';
import RegisterCustomer from '../pages/auth/RegisterCustomer';
import RegisterMechanic from '../pages/auth/RegisterMechanic';
import ForgotPassword from '../pages/auth/ForgotPassword';

// Role Dashboards
import CustomerDashboard from '../pages/customer/Dashboard';
import MechanicDashboard from '../pages/mechanic/Dashboard';
import AdminDashboard from '../pages/admin/Dashboard';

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
        </Route>

        {/* Mechanic Only */}
        <Route element={<RoleRoute allow={['mechanic']} />}>
          <Route path="/mechanic" element={<MechanicDashboard />} />
        </Route>

        {/* Admin Only */}
        <Route element={<RoleRoute allow={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>
      </Route>

      {/* Catch-all Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
