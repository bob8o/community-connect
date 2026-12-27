import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Building2 } from 'lucide-react';

export function NonprofitCard({ nonprofit }) {
  return (
    <article className="card overflow-hidden">
      <div className="h-40 bg-slate-100">
        {nonprofit.logo_url ? (
          <img
            src={nonprofit.logo_url}
            alt={nonprofit.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="h-full flex items-center justify-center">
            <Building2 className="h-12 w-12 text-slate-400" />
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between mb-1">
          <h3 className="text-xl font-semibold text-slate-900">{nonprofit.name}</h3>
          {nonprofit.city && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              {nonprofit.city}{nonprofit.state ? `, ${nonprofit.state}` : ''}
            </span>
          )}
        </div>
        {nonprofit.mission && (
          <p className="mt-1 text-sm text-slate-600 line-clamp-2">{nonprofit.mission}</p>
        )}
        <div className="mt-4 space-y-2">
          {nonprofit.address && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <MapPin className="h-4 w-4 shrink-0" /> {nonprofit.address}
            </p>
          )}
          {nonprofit.phone && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Phone className="h-4 w-4 shrink-0" /> {nonprofit.phone}
            </p>
          )}
          {nonprofit.email && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Mail className="h-4 w-4 shrink-0" /> {nonprofit.email}
            </p>
          )}
        </div>
      </div>
      <div className="border-t border-slate-100 p-4">
        <Link to={`/nonprofits/${nonprofit.id}`} className="btn-primary w-full text-center">
          View Organization
        </Link>
      </div>
    </article>
  );
}
