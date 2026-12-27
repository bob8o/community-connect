import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Plus, Save, Mail, Phone, MapPin, Building2 } from 'lucide-react';
import { toast } from '../components/Navbar';
import { ResourceCard } from '../components/ResourceCard';

const INITIAL_FORM = {
  name: '',
  description: '',
  category: '',
  address: '',
  city: '',
  state: '',
  zip_code: '',
  phone: '',
  contact_person: '',
  is_active: true,
};

/**
 * Nonprofit admin resource management.
 *
 * Note: the shared API spec exposes GET /api/resources, GET /:id and POST
 * /api/resources only (no update/delete endpoints), so this page supports
 * creating and listing resources. Edit/delete would require matching backend
 * endpoints.
 */
export default function ManageResources() {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get('/resources')
      .then((res) => {
        if (!cancelled) {
          setResources((res.data.resources || []).filter((r) => r.is_active !== false));
        }
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load resources.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name) {
      e.name = 'Resource name is required.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await api.post('/resources', {
        ...form,
        phone: form.phone || undefined,
        contact_person: form.contact_person || undefined,
      });
      toast('Resource created.', 'success');
      setForm({ ...INITIAL_FORM });
      setErrors({});
    } catch (err) {
      toast(
        err.response?.data?.error?.message || 'Failed to create resource.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Manage Resources</h1>
        <p className="text-sm text-slate-500">
          Community resources such as food banks, libraries, and centers.
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <section className="mb-8 card p-6">
        <h2 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">
          Create resource
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Name <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`pl-9 ${errors.name ? 'input-error' : ''}`}
              />
            </div>
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. Food & Nutrition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                City
              </label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                State
              </label>
              <input
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ZIP
              </label>
              <input
                value={form.zip_code}
                onChange={(e) => setForm({ ...form, zip_code: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phone
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contact person
            </label>
            <input
              value={form.contact_person}
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            <label className="text-sm text-slate-700">Active</label>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-end gap-3">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? <Save className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              Create resource
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">
          Resources
        </h2>
        {loading ? (
          <div className="h-32 flex items-center justify-center text-slate-400">
            Loading…
          </div>
        ) : resources.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            <Building2 className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-semibold text-slate-900">No resources yet</h3>
            <p>Create one above to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {resources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        )}
      </section>

      <p className="mt-6 text-xs text-slate-400">
        Administered resources belong to nonprofits owned by {user?.first_name || 'you'}
        ({user?.role}). Update and delete endpoints can be wired here once the
        backend exposes them.
      </p>
    </div>
  );
}
