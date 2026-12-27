import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { OpportunityCard } from '../components/OpportunityCard';
import { Calendar, Search, Filter, Users } from 'lucide-react';

export default function Opportunities() {
  const [opportunities, setOpportunities] = useState([]);
  const [nonprofits, setNonprofits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [nonprofitId, setNonprofitId] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [oRes, nRes] = await Promise.all([
          api.get('/opportunities'),
          api.get('/nonprofits'),
        ]);
        if (cancelled) return;
        setOpportunities((oRes.data.opportunities || []).filter((o) => o.is_active));
        setNonprofits(nRes.data.nonprofits || []);
      } catch (err) {
        if (cancelled) return;
        setError('Failed to load opportunities. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = opportunities.filter((o) => {
    const matchSearch =
      o.title.toLowerCase().includes(search.toLowerCase()) ||
      o.description.toLowerCase().includes(search.toLowerCase()) ||
      (o.location || '').toLowerCase().includes(search.toLowerCase()) ||
      o.roles_needed.some((r) => r.toLowerCase().includes(search.toLowerCase()));
    const matchNonprofit = !nonprofitId || o.nonprofit_id === nonprofitId;
    return matchSearch && matchNonprofit;
  });

  const nonprofitName =
    nonprofits.find((n) => n.id === nonprofitId)?.name || '';

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Opportunities</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <h3 className="h-8 bg-slate-200 rounded-lg mb-2" />
              <p className="h-4 bg-slate-200 rounded w-3/4 mb-4" />
              <div className="h-8 bg-slate-200 rounded w-1/2 mb-3" />
              <div className="h-8 bg-slate-200 rounded w-1/3" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Opportunities</h1>
          <p className="text-slate-600">
            Find a volunteer shift that fits your schedule and interests.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-3.5 h-4 w-4 text-slate-400"
            />
            <input
              type="search"
              placeholder="Search title, location, or role"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={nonprofitId}
            onChange={(e) => setNonprofitId(e.target.value)}
            className="block w-full sm:w-48"
          >
            <option value="">All organizations</option>
            {nonprofits.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <p className="mb-6 text-sm text-slate-500">
        {filtered.length} opportunity{filtered.length !== 1 ? 's' : ''}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((o) => (
          <OpportunityCard
            key={o.id}
            opportunity={o}
            showNonprofitName={nonprofitName || undefined}
          />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full card p-16 text-center text-slate-500">
            <Calendar className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-semibold text-slate-900">No matching opportunities</h3>
            <p>Try adjusting your search or filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
