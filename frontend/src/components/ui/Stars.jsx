import { Star } from 'lucide-react';

/** Read-only star rating; pass onChange to make it an input. */
export default function Stars({ value = 0, count, size = 'sm', onChange }) {
  const px = size === 'lg' ? 'w-7 h-7' : 'w-4 h-4';
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= Math.round(value);
          const icon = <Star className={`${px} ${filled ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />;
          return onChange ? (
            <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} className="p-0.5">
              {icon}
            </button>
          ) : (
            <span key={n}>{icon}</span>
          );
        })}
      </span>
      {count !== undefined && <span className="text-xs text-sky-700">{count}</span>}
    </span>
  );
}
