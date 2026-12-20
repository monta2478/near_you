import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const getRoleHomePath = (role: 'customer' | 'mechanic' | 'admin'): string => {
  switch (role) {
    case 'customer':
      return '/customer';
    case 'mechanic':
      return '/mechanic';
    case 'admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
};

export const PublicRoute: React.FC = () => {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
