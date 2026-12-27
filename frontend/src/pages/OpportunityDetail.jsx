import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { SignupButton } from '../components/SignupButton';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  ShieldCheck,
  Edit2 as EditIcon,
  Phone,
  Mail,
} from 'lucide-react';
import { toast } from '../components/Navbar';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

export default function OpportunityDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [opportunity, setOpportunity] = useState(null);
  const [nonprofit, setNonprofit] = useState(null);
  const [alreadySignedUp, setAlreadySignedUp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const oRes = await api.get(`/opportunities/${id}`);
        if (cancelled) return;
        setOpportunity(oRes.data.opportunity);
        if (oRes.data.opportunity?.nonprofit_id) {
          const nRes = await api.get(`/nonprofits/${oRes.data.opportunity.nonprofit_id}`);
          if (!cancelled) setNonprofit(nRes.data.nonprofit);
        }
        if (!cancelled && user && user.role === 'volunteer') {
          const sRes = await api.get('/signups/my');
          const signups = sRes.data.signups || [];
          setAlreadySignedUp(
            signups.some(
              (s) => s.opportunity_id === id && s.status !== 'cancelled',
            ),
          );
        }
      } catch (err) {
        if (cancelled) return;
        setError('Opportunity not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (id) load();
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  const isAdminOwner =
    Boolean(user) &&
    user.role === 'nonprofit_admin' &&
    Boolean(nonprofit) &&
    nonprofit.user_id === user.id;

  const handleDelete = async () => {
    if (
      !window.confirm(
        'Deactivate this opportunity? Volunteers signed up will be affected.',
      )
    ) {
      return;
    }
    try {
      await api.delete(`/opportunities/${id}`);
      toast('Opportunity deactivated.', 'success');
      navigate('/opportunities');
    } catch (err) {
      toast(
        err.response?.data?.error?.message || 'Failed to deactivate opportunity.',
        'error',
      );
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="card p-8 animate-pulse">
          <h3 className="h-8 bg-slate-200 rounded-lg mb-2" />
          <p className="h-4 bg-slate-200 rounded w-1/2 mb-4" />
          <div className="h-8 bg-slate-200 rounded w-1/3" />
          <div className="h-8 bg-slate-200 rounded w-2/3 mt-2" />
        </div>
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800 inline-block">
          <p className="font-medium">
            {error || 'This opportunity could not be found.'}
          </p>
          <Link to="/opportunities" className="mt-3 btn-ghost">
            Browse opportunities
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <nav className="mb-6 flex items-center gap-1 text-sm text-slate-500">
        <Link to="/opportunities" className="hover:text-blue-600">
          Opportunities
        </Link>
        <span>&rsaquo;</span>
        <span className="text-slate-900 font-medium">{opportunity.title}</span>
      </nav>

      <article className="card overflow-hidden">
        <div className="p-6">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                {opportunity.title}
              </h1>
              {nonprofit && (
                <p className="text-sm text-slate-500 mt-1">
                  Hosted by{' '}
                  <Link
                    to={`/nonprofits/${nonprofit.id}`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {nonprofit.name}
                  </Link>
                </p>
              )}
            </div>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              opportunity.is_active
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-rose-100 text-rose-700'
            }`}>
              {opportunity.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="mt-2 text-lg text-slate-600">
            {opportunity.description}
          </p>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="text-slate-600">{formatDate(opportunity.event_date)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="text-slate-600">
                {opportunity.start_time} – {opportunity.end_time}
              </span>
            </div>
            {opportunity.location && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="text-slate-600">{opportunity.location}</span>
              </div>
            )}
            {opportunity.roles_needed && opportunity.roles_needed.length > 0 && (
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="text-slate-600">
                  {opportunity.roles_needed.join(', ')}
                </span>
              </div>
            )}
          </div>
          {opportunity.roles_needed && opportunity.roles_needed.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {opportunity.roles_needed.map((role) => (
                <span
                  key={role}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
                >
                  {role}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-slate-100 p-6">
          <h3 className="font-semibold text-slate-900 mb-3">
            Join this opportunity
          </h3>
          {!user ? (
            <div className="bg-blue-50 rounded-xl p-4">
              <p className="text-sm text-blue-800 mb-3">
                Log in to sign up for this opportunity.
              </p>
              <Link
                to="/login"
                className="btn-primary inline-block text-center"
              >
                Log in
              </Link>
            </div>
          ) : user.role === 'nonprofit_admin' ? (
            <p className="text-sm text-slate-500">
              Nonprofit administrators cannot sign up for opportunities.
            </p>
          ) : (
            <SignupButton
              opportunity={opportunity}
              user={user}
              alreadySignedUp={alreadySignedUp}
            />
          )}
          {isAdminOwner && (
            <div className="mt-4 flex gap-2">
              <Link
                to={`/manage-opportunities?edit=${id}`}
                className="btn-outline flex-1 text-center text-sm"
              >
                Edit opportunity
              </Link>
              <button
                onClick={handleDelete}
                className="btn-danger flex-1 text-center text-sm"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
