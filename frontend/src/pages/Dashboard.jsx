import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Calendar, Users, Building2, ShieldCheck, Clock } from 'lucide-react';
import { toast } from '../components/Navbar';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [signups, setSignups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this signup?')) {
      return;
    }
    try {
      await api.delete(`/signups/${id}`);
      toast('Signup cancelled.', 'success');
      loadMySignups();
    } catch (err) {
      toast(
        err.response?.data?.error?.message || 'Failed to cancel signup.',
        'error',
      );
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (user?.role === 'volunteer') {
      loadMySignups();
    } else {
      setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  const loadMySignups = async () => {
    try {
      const [sRes, oRes] = await Promise.all([
        api.get('/signups/my'),
        api.get('/opportunities'),
      ]);
      const s = sRes.data.signups || [];
      const byId = Object.fromEntries(
        (oRes.data.opportunities || []).map((o) => [o.id, o]),
      );
      setSignups(
        s.map((signup) => ({
          ...signup,
          opportunity: byId[signup.opportunity_id],
        })),
      );
    } catch {
      setError('Failed to load your signups.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">
          Dashboard
        </h1>
        <div className="card p-8 animate-pulse">
          <div className="h-8 bg-slate-200 rounded-lg mb-4" />
          <div className="h-4 bg-slate-200 rounded w-1/2 mb-4" />
          <div className="h-4 bg-slate-200 rounded w-3/4" />
        </div>
      </div>
    );
  }

  if (user?.role === 'volunteer') {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Dashboard</h1>
            <p className="text-slate-600">Welcome back, {user.first_name}.</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <h2 className="text-xl font-bold text-slate-900 mb-4">My Signups</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {signups.map((s) => {
            const o = s.opportunity;
            return (
              <article key={s.id} className="card p-4">
                {o ? (
                  <>
                    <h3 className="font-semibold text-slate-900">{o.title}</h3>
                    <p className="text-sm text-slate-600">
                      {o.event_date} &middot; {o.start_time}&ndash;{o.end_time}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">{o.location}</p>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                      s.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : s.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {s.status}
                    </span>
                    <button
                      onClick={() => handleCancel(s.id)}
                      className="mt-3 text-xs text-rose-600 hover:underline"
                    >
                      Cancel signup
                    </button>
                  </>
                ) : (
                  <p className="text-slate-500">Loading…</p>
                )}
              </article>
            );
          })}
          {signups.length === 0 && (
            <div className="col-span-full card p-16 text-center text-slate-500">
              <Calendar className="mx-auto h-12 w-12 text-slate-300 mb-3" />
              <h3 className="font-semibold text-slate-900">No signups yet</h3>
              <p>Browse opportunities and sign up for ones that interest you.</p>
              <Link
                to="/opportunities"
                className="mt-4 btn-primary inline-block text-center"
              >
                Browse Opportunities
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Nonprofit admin dashboard
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Organization Dashboard</h1>
        <p className="text-slate-600">
          Manage your nonprofit's opportunities and resources.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="card p-5">
          <p className="text-sm text-slate-500 mb-2">Opportunities</p>
          <p className="text-2xl font-bold text-slate-900">—</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500 mb-2">Resources</p>
          <p className="text-2xl font-bold text-slate-900">—</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500 mb-2">Signed Up</p>
          <p className="text-2xl font-bold text-slate-900">—</p>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <Link
          to="/manage-opportunities"
          className="btn-primary w-full md:w-auto text-center"
        >
          Manage Opportunities
        </Link>
        <Link
          to="/manage-resources"
          className="btn-outline w-full md:w-auto text-center"
        >
          Manage Resources
        </Link>
      </div>

      <div className="mt-8 card p-6">
        <h3 className="font-bold text-slate-900 mb-3">Seed accounts</h3>
        <p className="text-sm text-slate-600">
          Sign in with {user.role === 'nonprofit_admin' ? 'dana.chen@greenfuture.org' : 'alex.rivera@example.com'}
          to explore the platform as a{' '}
          {user.role === 'nonprofit_admin' ? 'nonprofit administrator' : 'volunteer'}.
        </p>
      </div>
    </div>
  );
}
