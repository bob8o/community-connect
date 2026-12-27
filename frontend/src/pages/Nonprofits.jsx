import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { NonprofitCard } from '../components/NonprofitCard';
import { Users, Search } from 'lucide-react';

export default function Nonprofits() {
  const [nonprofits, setNonprofits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/nonprofits')
      .then((res) => {
        if (!cancelled) setNonprofits(res.data.nonprofits || []);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load nonprofits. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = nonprofits.filter(
    (n) =>
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      (n.city || '').toLowerCase().includes(search.toLowerCase()) ||
      (n.state || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Nonprofits</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-40 bg-slate-200 rounded-xl mb-4" />
              <h3 className="h-8 bg-slate-200 rounded-lg mb-2" />
              <p className="h-4 bg-slate-200 rounded w-3/4 mb-3" />
              <p className="h-4 bg-slate-200 rounded w-1/2 mt-2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Nonprofits</h1>
          <p className="text-slate-600">
            Browse organizations posting volunteer opportunities.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search
            className="absolute left-3 top-3.5 h-4 w-4 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search by name, city, or state"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <p className="mb-6 text-sm text-slate-500">
        {filtered.length} of {nonprofits.length} organization{nonprofits.length !== 1 ? 's' : ''}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((n) => (
          <NonprofitCard key={n.id} nonprofit={n} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full card p-16 text-center text-slate-500">
            <Users className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-semibold text-slate-900">No matching nonprofits</h3>
            <p>Try adjusting your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
