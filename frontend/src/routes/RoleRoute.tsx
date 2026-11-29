import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from './PublicRoute';

interface RoleRouteProps {
  allow: ('customer' | 'mechanic' | 'admin')[];
}

export const RoleRoute: React.FC<RoleRouteProps> = ({ allow }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allow.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
};

export default RoleRoute;
