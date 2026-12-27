import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { NonprofitCard } from '../components/NonprofitCard';
import { OpportunityCard } from '../components/OpportunityCard';
import { Users, Calendar, Sparkles, ArrowRight } from 'lucide-react';

export default function Home() {
  const [nonprofits, setNonprofits] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [nRes, oRes] = await Promise.all([
          api.get('/nonprofits'),
          api.get('/opportunities'),
        ]);
        if (cancelled) return;
        setNonprofits(nRes.data.nonprofits || []);
        setOpportunities((oRes.data.opportunities || []).filter((o) => o.is_active));
      } catch (err) {
        if (cancelled) return;
        setError(
          'Unable to load featured organizations and opportunities. Please refresh and try again.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const skeleton = (n) => (
    <div key={n} className="card p-5 animate-pulse">
      <div className="h-40 bg-slate-200 rounded-xl mb-4" />
      <h3 className="h-8 bg-slate-200 rounded-lg mb-2" />
      <p className="h-4 bg-slate-200 rounded w-3/4 mb-3" />
      <div className="h-8 bg-slate-200 rounded w-1/2" />
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h1 className="mb-8 text-3xl font-bold text-slate-900 text-balance">
          CommunityConnect
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(skeleton)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800 inline-block">
          <p className="font-medium">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 btn-ghost"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight text-balance">
          Volunteer with Purpose<span className="text-blue-600">.</span>
        </h1>
        <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
          Find local volunteer opportunities, support nonprofits, and give back to your community.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/opportunities" className="btn-primary">
            Browse Opportunities
          </Link>
          {!user && <Link to="/register" className="btn-outline">Join as a Volunteer</Link>}
          {user && <Link to="/dashboard" className="btn-outline">My Dashboard</Link>}
        </div>
      </div>

      <section className="mb-16">
        <div className="section-header">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Nonprofits</h2>
            <p className="text-slate-600">Organizations powering change in your area.</p>
          </div>
          <Link to="/nonprofits" className="btn-ghost">
            View all <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {nonprofits.slice(0, 6).map((n) => (
            <NonprofitCard key={n.id} nonprofit={n} />
          ))}
          {nonprofits.length === 0 && (
            <div className="col-span-full card p-12 text-center text-slate-500">
              No nonprofits listed yet.
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="section-header">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Opportunities</h2>
            <p className="text-slate-600">Sign up for shifts that fit your schedule.</p>
          </div>
          <Link to="/opportunities" className="btn-ghost">
            View all <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.slice(0, 6).map((o) => (
            <OpportunityCard key={o.id} opportunity={o} />
          ))}
          {opportunities.length === 0 && (
            <div className="col-span-full card p-12 text-center text-slate-500">
              No upcoming opportunities right now.
            </div>
          )}
        </div>
      </section>

      <section className="mt-16 card p-8 md:p-12 bg-blue-900 text-white text-center">
        <h2 className="text-3xl font-bold mb-4">Ready to get involved?</h2>
        <p className="text-blue-100 mb-8 max-w-xl mx-auto">
          Create an account to sign up for opportunities, track your participation, and connect with nonprofits near you.
        </p>
        <Link
          to="/register"
          className="btn-primary inline-block shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50"
        >
          Create your account
        </Link>
      </section>
    </div>
  );
}
