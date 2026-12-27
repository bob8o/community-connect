import { Link } from 'react-router-dom';
import { Calendar, Clock, Users as UsersIcon, MapPin } from 'lucide-react';

export function OpportunityCard({ opportunity, showNonprofitName }) {
  const date = new Date(`${opportunity.event_date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <article className="card overflow-hidden">
      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-semibold text-slate-900">{opportunity.title}</h3>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
            {opportunity.max_volunteers} spots
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600 line-clamp-2">{opportunity.description}</p>
        <div className="mt-4 space-y-1.5 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" />
            <time>{date} &middot; {opportunity.event_date}</time>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            {opportunity.start_time} – {opportunity.end_time}
          </div>
          {opportunity.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" /> {opportunity.location}
            </div>
          )}
          {opportunity.roles_needed && opportunity.roles_needed.length > 0 && (
            <div className="flex items-center gap-2">
              <UsersIcon className="h-4 w-4 shrink-0" />
              {opportunity.roles_needed.join(', ')}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-slate-100 p-4 flex items-center justify-between gap-3">
        {showNonprofitName ? (
          <span className="text-xs font-medium text-slate-500">{showNonprofitName}</span>
        ) : null}
        <Link to={`/opportunities/${opportunity.id}`} className="btn-ghost text-sm">
          Details
        </Link>
      </div>
    </article>
  );
}
