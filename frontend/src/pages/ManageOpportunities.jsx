import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Plus, Save, X as XIcon, Trash2, Calendar, Clock, Mail } from 'lucide-react';
import { toast } from '../components/Navbar';

const INITIAL_FORM = {
  nonprofit_id: '',
  title: '',
  description: '',
  location: '',
  event_date: '',
  start_time: '',
  end_time: '',
  roles_needed: '',
  max_volunteers: '1',
  is_active: true,
};

export default function ManageOpportunities() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const editId = searchParams.get('edit') || undefined;

  const [opportunities, setOpportunities] = useState([]);
  const [nonprofits, setNonprofits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [oRes, nRes] = await Promise.all([
          api.get('/opportunities'),
          api.get('/nonprofits'),
        ]);
        if (cancelled) return;
        setOpportunities((oRes.data.opportunities || []).filter((o) => o.is_active !== false));
        setNonprofits(nRes.data.nonprofits || []);
        if (editId) {
          const opp = (oRes.data.opportunities || []).find((o) => o.id === editId);
          if (opp) {
            setForm({
              nonprofit_id: opp.nonprofit_id,
              title: opp.title,
              description: opp.description,
              location: opp.location || '',
              event_date: opp.event_date,
              start_time: opp.start_time.slice(0, 5),
              end_time: opp.end_time.slice(0, 5),
              roles_needed: (opp.roles_needed || []).join(', '),
              max_volunteers: String(opp.max_volunteers ?? 1),
              is_active: opp.is_active,
            });
          }
        }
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
  }, [editId]);

  const ownerByNonprofit = {};
  nonprofits.forEach((n) => {
    ownerByNonprofit[n.id] = n.user_id;
  });
  const isOwner = (o) => ownerByNonprofit[o.nonprofit_id] === user?.id;
  const ownedOpportunities = opportunities.filter(isOwner);

  const validate = () => {
    const e = {};
    if (!form.nonprofit_id) {
      e.nonprofit_id = 'Select a nonprofit.';
    }
    if (!form.title) {
      e.title = 'Title is required.';
    }
    if (!form.description) {
      e.description = 'Description is required.';
    }
    if (!form.event_date) {
      e.event_date = 'Event date is required.';
    }
    if (!form.start_time) {
      e.start_time = 'Start time is required.';
    }
    if (!form.end_time) {
      e.end_time = 'End time is required.';
    }
    const maxVol = Number(form.max_volunteers);
    if (!form.max_volunteers || !Number.isInteger(maxVol) || maxVol < 1) {
      e.max_volunteers = 'Must be a whole number of 1 or more.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        nonprofit_id: form.nonprofit_id,
        title: form.title,
        description: form.description,
        location: form.location || undefined,
        event_date: form.event_date,
        start_time: `${form.start_time}:00`,
        end_time: `${form.end_time}:00`,
        roles_needed: form.roles_needed.split(',').map((r) => r.trim()).filter(Boolean),
        max_volunteers: Number(form.max_volunteers),
        is_active: form.is_active,
      };
      if (editId) {
        await api.put(`/opportunities/${editId}`, payload);
        toast('Opportunity updated.', 'success');
      } else {
        await api.post('/opportunities', payload);
        toast('Opportunity created.', 'success');
      }
      setForm({ ...INITIAL_FORM });
      setErrors({});
      navigate('/manage-opportunities');
    } catch (err) {
      toast(
        err.response?.data?.error?.message || 'Failed to save opportunity.',
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        'Deactivate this opportunity? Volunteers signed up will be affected.',
      )
    ) {
      return;
    }
    setConfirmDelete(null);
    try {
      await api.delete(`/opportunities/${id}`);
      toast('Opportunity deleted.', 'success');
    } catch (err) {
      toast(
        err.response?.data?.error?.message || 'Failed to delete opportunity.',
        'error',
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">
          {editId ? 'Edit Opportunity' : 'Manage Opportunities'}
        </h1>
        <p className="text-sm text-slate-500">
          Create and edit volunteer opportunities for the nonprofits you administer.
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <section className="mb-8 card p-6">
        <h2 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">
          {editId ? 'Edit' : 'Create'} opportunity
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nonprofit <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <select
              value={form.nonprofit_id}
              onChange={(e) => setForm({ ...form, nonprofit_id: e.target.value })}
              className="block w-full"
            >
              <option value="">Select a nonprofit</option>
              {nonprofits.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            {errors.nonprofit_id && (
              <p className="mt-1 text-xs text-rose-600">{errors.nonprofit_id}</p>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Title <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              {...(errors.title ? { className: 'input-error' } : {})}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              {...(errors.description ? { className: 'input-error' } : {})}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Location
            </label>
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Event date <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              type="date"
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              {...(errors.event_date ? { className: 'input-error' } : {})}
            />
            {errors.event_date && (
              <p className="mt-1 text-xs text-rose-600">{errors.event_date}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Start time <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              type="time"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              {...(errors.start_time ? { className: 'input-error' } : {})}
            />
            {errors.start_time && (
              <p className="mt-1 text-xs text-rose-600">{errors.start_time}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              End time <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              type="time"
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              {...(errors.end_time ? { className: 'input-error' } : {})}
            />
            {errors.end_time && (
              <p className="mt-1 text-xs text-rose-600">{errors.end_time}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Roles needed (comma-separated)
            </label>
            <input
              value={form.roles_needed}
              onChange={(e) => setForm({ ...form, roles_needed: e.target.value })}
              placeholder="e.g. tutoring, mentoring"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Max volunteers
            </label>
            <input
              type="number"
              value={form.max_volunteers}
              onChange={(e) => setForm({ ...form, max_volunteers: e.target.value })}
              {...(errors.max_volunteers ? { className: 'input-error' } : {})}
            />
            {errors.max_volunteers && (
              <p className="mt-1 text-xs text-rose-600">{errors.max_volunteers}</p>
            )}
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
              {submitting ? <Save className="h-4 w-4 mr-2" /> : ''}
              {editId ? 'Update opportunity' : 'Create opportunity'}
            </button>
            {editId && (
              <Link to="/manage-opportunities" className="btn-ghost">
                Cancel edit
              </Link>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">
          Your opportunities
        </h2>
        {loading ? (
          <div className="h-32 flex items-center justify-center text-slate-400">
            Loading…
          </div>
        ) : ownedOpportunities.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            No opportunities found. Create one above to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ownedOpportunities.map((o) => (
              <article key={o.id} className="card p-4">
                <h3 className="font-semibold text-slate-900">{o.title}</h3>
                <p className="text-sm text-slate-600">
                  {o.event_date} &middot; {o.start_time}&ndash;{o.end_time}
                </p>
                <p className="text-xs text-slate-500">
                  {o.max_volunteers} volunteer{o.max_volunteers !== 1 ? 's' : ''}
                </p>
                <span className={`text-xs font-medium ${o.is_active ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {o.is_active ? 'Active' : 'Inactive'}
                </span>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => navigate(`/manage-opportunities?edit=${o.id}`)}
                    className="flex-1 btn-outline text-center text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(o.id)}
                    className="flex-1 btn-danger text-center text-xs"
                  >
                    Delete
                  </button>
                </div>
                {confirmDelete === o.id && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex gap-2">
                    <button
                      onClick={() => handleDelete(o.id)}
                      className="flex-1 btn-danger text-center text-xs"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmDelete(null)}
                      className="flex-1 btn-outline text-center text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
