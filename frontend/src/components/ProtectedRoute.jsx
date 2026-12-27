import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from './Navbar';

/**
 * Route protection by role.
 *
 * - While the session is loading, shows a loading shell.
 * - Unauthenticated users are redirected to /login (the original location is saved
 *   so they can be sent back after logging in).
 * - Authenticated users lacking a required role are redirected home with a warning toast.
 * - Renders `children` only when the session is loaded and the role check passes.
 */
export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-600">Loading session…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    toast(`This area is for ${roles.join(' or ')} only.`, 'warning');
    return <Navigate to="/" replace />;
  }

  return children;
}
