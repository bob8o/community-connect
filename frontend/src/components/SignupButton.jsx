import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from './Navbar';
import { Plus, Clock as ClockIcon, CheckCircle2 } from 'lucide-react';

/**
 * Sign-up button for an opportunity.
 *
 * - Guards unauthenticated clicks with a login prompt toast.
 * - POSTs to /api/signups and shows success/error toasts.
 * - When alreadySignedUp is true, renders a disabled "Signed up" state.
 */
export function SignupButton({ opportunity, user, alreadySignedUp }) {
  const [pending, setPending] = useState(false);

  const handleSignup = async (event) => {
    event.preventDefault();
    if (!user) {
      toast('Please log in before signing up for an opportunity.', 'warning');
      return;
    }
    setPending(true);
    try {
      await api.post('/signups', { opportunity_id: opportunity.id });
      toast('You are signed up!', 'success');
    } catch (err) {
      // A 401 is handled globally by AuthContext via the cc:unauthorized event.
      const msg =
        err.response?.data?.error?.message || 'Unable to sign up. Please try again.';
      toast(msg, 'error');
    } finally {
      setPending(false);
    }
  };

  if (alreadySignedUp) {
    return (
      <button
        disabled
        className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800"
      >
        <CheckCircle2 className="h-4 w-4" /> Signed up
      </button>
    );
  }

  return (
    <button
      onClick={handleSignup}
      disabled={pending}
      className="btn-primary w-full"
    >
      {pending ? (
        <ClockIcon className="h-4 w-4 animate-spin" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
      {pending ? 'Signing up…' : 'Sign Up'}
    </button>
  );
}
