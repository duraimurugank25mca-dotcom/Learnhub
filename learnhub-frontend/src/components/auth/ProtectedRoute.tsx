import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { UserRole } from "../../types";
import { LoadingSpinner } from "../ui/LoadingSpinner";

interface ProtectedRouteProps {
  allowedRole: UserRole | UserRole[];
  requiredPermission?: string;
  children: React.ReactNode;
}

export function getHomeDashboard(role?: UserRole | string): string {
  if (role === "SUPER_ADMIN") return "/superadmin/dashboard";
  if (role === "ADMIN") return "/admin/dashboard";
  return "/student/dashboard";
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRole,
  requiredPermission,
  children,
}) => {
  const { user, token, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Verifying session..." />;
  }

  if (!token || !user) {
    return <Navigate to="/select-college" replace />;
  }

  if (user.must_change_password && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }

  const allowed = Array.isArray(allowedRole) ? allowedRole : [allowedRole];
  if (!allowed.includes(user.role)) {
    return <Navigate to={getHomeDashboard(user.role)} replace />;
  }

  if (requiredPermission && user.role === "ADMIN") {
    const perms = user.permissions || [];
    if (!perms.includes(requiredPermission)) {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return <>{children}</>;
};
