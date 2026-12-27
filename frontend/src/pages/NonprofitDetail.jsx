import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { OpportunityCard } from '../components/OpportunityCard';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Users,
} from 'lucide-react';

export default function NonprofitDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [nonprofit, setNonprofit] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [nRes, oRes] = await Promise.all([
          api.get(`/nonprofits/${id}`),
          api.get('/opportunities', { params: { nonprofit_id: id } }),
        ]);
        if (cancelled) return;
        setNonprofit(nRes.data.nonprofit);
        setOpportunities((oRes.data.opportunities || []).filter((o) => o.is_active));
      } catch (err) {
        if (cancelled) return;
        setError('Nonprofit not found.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (id) load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const isOwner =
    Boolean(user) &&
    user.role === 'nonprofit_admin' &&
    Boolean(nonprofit) &&
    nonprofit.user_id === user.id;

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="card p-8 animate-pulse">
          <div className="h-40 bg-slate-200 rounded-xl mb-4" />
          <h3 className="h-8 bg-slate-200 rounded-lg mb-2" />
          <p className="h-4 bg-slate-200 rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (error || !nonprofit) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800 inline-block">
          <p className="font-medium">
            {error || 'This nonprofit could not be found.'}
          </p>
          <Link to="/nonprofits" className="mt-3 btn-ghost">
            Browse nonprofits
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <nav className="mb-6 flex items-center gap-1 text-sm text-slate-500">
        <Link to="/nonprofits" className="hover:text-blue-600">
          Nonprofits
        </Link>
        <span>&rsaquo;</span>
        <span className="text-slate-900 font-medium">{nonprofit.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="relative h-64 bg-slate-100 rounded-2xl overflow-hidden mb-5">
            {nonprofit.logo_url ? (
              <img
                src={nonprofit.logo_url}
                alt={nonprofit.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="h-full flex items-center justify-center">
                <Building2 className="h-16 w-16 text-slate-400" />
              </div>
            )}
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            {nonprofit.name}
          </h1>
          <p className="text-lg text-slate-600 mb-6">
            {nonprofit.description || 'No description available.'}
          </p>
          {nonprofit.mission && (
            <div className="mb-6 p-5 rounded-2xl border border-slate-200 bg-blue-50">
              <p className="text-sm font-semibold text-blue-900 mb-1">Mission</p>
              <p className="text-sm text-blue-800">{nonprofit.mission}</p>
            </div>
          )}
          <div className="space-y-3">
            {nonprofit.address && (
              <p className="flex items-start gap-3 text-sm text-slate-600">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                {nonprofit.address}
              </p>
            )}
            {nonprofit.city && (
              <p className="flex items-start gap-3 text-sm text-slate-600">
                <span className="shrink-0 mt-0.5" />
                {nonprofit.city}, {nonprofit.state || ''} {nonprofit.zip_code || ''}
              </p>
            )}
            {nonprofit.phone && (
              <p className="flex items-start gap-3 text-sm text-slate-600">
                <Phone className="h-4 w-4 shrink-0 mt-0.5" />
                {nonprofit.phone}
              </p>
            )}
            {nonprofit.email && (
              <p className="flex items-start gap-3 text-sm text-slate-600">
                <Mail className="h-4 w-4 shrink-0 mt-0.5" />
                {nonprofit.email}
              </p>
            )}
            {nonprofit.website && (
              <p className="flex items-start gap-3 text-sm text-slate-600">
                <a
                  href={nonprofit.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {nonprofit.website}
                </a>
              </p>
            )}
          </div>
        </div>

        <aside className="lg:col-span-1 space-y-6">
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-1 text-sm uppercase tracking-wider text-slate-500">
              Upcoming opportunities
            </h3>
            {opportunities.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active opportunities right now.
              </p>
            ) : (
              <div className="space-y-4">
                {opportunities.map((o) => (
                  <div key={o.id} className="card p-4 border-none shadow-none hover:shadow-sm">
                    <h4 className="font-semibold text-slate-900 text-sm">
                      {o.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {o.event_date} &middot; {o.start_time}&ndash;{o.end_time}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {isOwner && (
              <Link
                to="/manage-opportunities"
                className="btn-outline w-full text-center text-sm"
              >
                Manage opportunities
              </Link>
            )}
          </div>

          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-1 text-sm uppercase tracking-wider text-slate-500">
              About {nonprofit.name}
            </h3>
            <p className="text-sm text-slate-600">
              {nonprofit.description || '—'}
            </p>
          </div>
        </aside>
      </div>

      <section className="mt-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Volunteer with {nonprofit.name}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.map((o) => (
            <OpportunityCard
              key={o.id}
              opportunity={o}
              showNonprofitName={nonprofit.name}
            />
          ))}
          {opportunities.length === 0 && (
            <div className="col-span-full card p-12 text-center text-slate-500">
              No upcoming opportunities.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
