import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types/auth';

interface ProtectedRouteProps {
    children: ReactNode;
    allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
    const { userRole, isAuthenticated } = useAuth();

    if (!isAuthenticated) {
        // Re-route to dashboard when not authenticated. They have auto login logic or dashboard handles it.
        return <Navigate to="/dashboard" replace />;
    }

    if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
        // Disallow access based on roles
        if (userRole === 'CUSTOMER') {
            return <Navigate to="/customer-cart" replace />;
        }
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}
