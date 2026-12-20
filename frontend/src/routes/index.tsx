import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import PublicRoute, { getRoleHomePath } from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import { useAuth } from '../context/AuthContext';
import Header from '../components/header/header';
import Footer from '../components/footer/Footer';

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

import AdminLogin from '../pages/admin/AdminLogin';
import AdminDashboard from '../pages/admin/Dashboard';
import NidReview from '../pages/admin/NidReview';
import NotFound from '../pages/NotFound';

const AdminEntry: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

export const AppRoutes: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#475569]">
      <Header />
      <div className="flex-1 flex flex-col">
        <Routes>
      {/* Landing Page */}
      <Route path="/" element={<App />} />

      {/* Admin Entry: /admin -> /admin/login when logged out, /admin/dashboard when admin */}
      <Route path="/admin" element={<AdminEntry />} />

      {/* Public Only Auth Routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/register" element={<RegisterCustomer />} />
        <Route path="/register/customer" element={<RegisterCustomer />} />
        <Route path="/register/mechanic" element={<RegisterMechanic />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Protected Customer & Mechanic Routes */}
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
      </Route>

      {/* Protected Admin Routes (unauthenticated redirects to /admin/login) */}
      <Route element={<ProtectedRoute redirectTo="/admin/login" />}>
        <Route element={<RoleRoute allow={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/nid/:id" element={<NidReview />} />
        </Route>
      </Route>

          {/* 404 Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
};

export default AppRoutes;
