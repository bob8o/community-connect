import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar, ToastHost } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Nonprofits from './pages/Nonprofits';
import NonprofitDetail from './pages/NonprofitDetail';
import Opportunities from './pages/Opportunities';
import OpportunityDetail from './pages/OpportunityDetail';
import Dashboard from './pages/Dashboard';
import ManageOpportunities from './pages/ManageOpportunities';
import ManageResources from './pages/ManageResources';

function RouterShell() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-600 font-medium">Loading CommunityConnect…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <ToastHost />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/nonprofits" element={<Nonprofits />} />
        <Route path="/nonprofits/:id" element={<NonprofitDetail />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/opportunities/:id" element={<OpportunityDetail />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['volunteer', 'nonprofit_admin']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manage-opportunities"
          element={
            <ProtectedRoute roles={['nonprofit_admin']}>
              <ManageOpportunities />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manage-resources"
          element={
            <ProtectedRoute roles={['nonprofit_admin']}>
              <ManageResources />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RouterShell />
    </AuthProvider>
  );
}
