import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Menu,
  X,
  Users,
  Calendar,
  Building2,
  LogOut,
  Home as HomeIcon,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
} from 'lucide-react';

/**
 * Lightweight pub/sub toast store.
 *
 * Any page can import { toast } from './components/Navbar' and call
 * toast('Message', 'success' | 'error' | 'warning' | 'info') to show a
 * notification. ToastHost (mounted once in App.jsx) renders the toasts.
 * This avoids prop-drilling toast state through every page component.
 */
let toastListeners = new Set();
let toastId = 0;

export function toast(message, type = 'info') {
  const id = ++toastId;
  const item = { id, message, type };
  toastListeners.forEach((fn) => fn(item));
  setTimeout(() => {
    toastListeners.forEach((fn) => fn({ id, remove: true }));
  }, 5000);
  return id;
}

const toastIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastHost() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handler = (item) => {
      if (item.remove) {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
        return;
      }
      setToasts((prev) => [...prev, item]);
    };
    toastListeners.add(handler);
    return () => toastListeners.delete(handler);
  }, []);

  const typeStyles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    error: 'border-rose-200 bg-rose-50 text-rose-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    info: 'border-blue-200 bg-blue-50 text-blue-800',
  };

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const Icon = toastIcons[t.type] || Info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg shadow-slate-900/10 ${typeStyles[t.type]}`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <p>{t.message}</p>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="ml-auto opacity-60 hover:opacity-100 p-1 rounded"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

const navLinks = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/nonprofits', label: 'Nonprofits', icon: Users },
  { to: '/opportunities', label: 'Opportunities', icon: Calendar },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast('Signed out successfully.', 'success');
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="flex items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <Building2 className="h-8 w-8 text-blue-600" />
          <span className="font-bold text-xl tracking-tight text-slate-900">CommunityConnect</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                  }`
                }
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
                  }`}
                />
                {link.label}
              </Link>
            );
          })}
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="text-sm font-medium text-slate-600 hover:text-blue-600"
              >
                Dashboard
              </Link>
              {user.role === 'nonprofit_admin' && (
                <>
                  <Link
                    to="/manage-opportunities"
                    className="text-sm font-medium text-slate-600 hover:text-blue-600"
                  >
                    Manage Opportunities
                  </Link>
                  <Link
                    to="/manage-resources"
                    className="text-sm font-medium text-slate-600 hover:text-blue-600"
                  >
                    Manage Resources
                  </Link>
                </>
              )}
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-rose-600 hover:text-rose-700"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-slate-600 hover:text-blue-600"
              >
                Log in
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2 text-sm">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden inline-flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={`md:hidden overflow-hidden border-t border-slate-100 bg-white transition-all duration-300 ease-in-out ${
          menuOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 py-4 space-y-3">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                  }`
                }
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-500'
                  }`}
                />
                {link.label}
              </Link>
            );
          })}
          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-600"
              >
                Dashboard
              </Link>
              {user.role === 'nonprofit_admin' && (
                <>
                  <Link
                    to="/manage-opportunities"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-600"
                  >
                    Manage Opportunities
                  </Link>
                  <Link
                    to="/manage-resources"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-600"
                  >
                    Manage Resources
                  </Link>
                </>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-blue-600"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
