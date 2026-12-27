import { Link } from 'react-router-dom';
import { MapPin, Phone, Building2 } from 'lucide-react';

export function ResourceCard({ resource }) {
  return (
    <article className="card overflow-hidden">
      <div className="h-40 bg-slate-100 flex items-center justify-center">
        <Building2 className="h-12 w-12 text-slate-400" />
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between mb-1">
          <h3 className="text-xl font-semibold text-slate-900">{resource.name}</h3>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            resource.category ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
          }`}>
            {resource.category || 'Community'}
          </span>
        </div>
        {resource.description && (
          <p className="mt-1 text-sm text-slate-600 line-clamp-2">{resource.description}</p>
        )}
        <div className="mt-4 space-y-2">
          {resource.address && (
            <p className="flex items-start gap-3 text-sm text-slate-500">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5" /> {resource.address}
            </p>
          )}
          {resource.city && (
            <p className="flex items-start gap-3 text-sm text-slate-500">
              <span className="shrink-0 mt-0.5" />
              {resource.city}, {resource.state || ''} {resource.zip_code || ''}
            </p>
          )}
          {resource.phone && (
            <p className="flex items-start gap-3 text-sm text-slate-500">
              <Phone className="h-4 w-4 shrink-0 mt-0.5" /> {resource.phone}
            </p>
          )}
          {resource.contact_person && (
            <p className="flex items-start gap-3 text-sm text-slate-500">
              <span className="shrink-0 mt-0.5" />
              Contact: {resource.contact_person}
            </p>
          )}
        </div>
        <p className="mt-3 text-xs font-medium">
          {resource.is_active ? (
            <span className="text-emerald-600">Active</span>
          ) : (
            <span className="text-slate-400">Inactive</span>
          )}
        </p>
      </div>
    </article>
  );
}
