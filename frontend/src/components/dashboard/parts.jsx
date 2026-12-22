// Small building blocks shared by the two dashboards.
import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-gray-200 [scrollbar-width:none]">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`whitespace-nowrap px-3 sm:px-4 py-2.5 text-sm border-b-2 -mb-px transition ${
            value === t.id ? 'border-amber-500 text-gray-900 font-semibold' : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`ml-1.5 text-xs rounded-full px-1.5 py-0.5 ${t.highlight && t.count ? 'bg-amber-400 text-gray-900' : 'bg-gray-200 text-gray-700'}`}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`text-xs sm:text-sm px-3 py-1.5 rounded-full border transition ${
            value === o.id ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-500'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1 opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, tone = 'gray', onClick }) {
  const tones = {
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    green: 'bg-emerald-50 text-emerald-700',
    gray: 'bg-gray-100 text-gray-700',
  };
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={`text-left bg-white border border-gray-200 rounded-lg p-4 flex items-start gap-3 ${onClick ? 'hover:border-gray-400 hover:shadow-sm transition' : ''}`}
    >
      <span className={`rounded-md p-2 ${tones[tone]}`}>
        <Icon className="w-5 h-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-semibold text-gray-900 leading-tight">{value}</span>
        <span className="block text-sm text-gray-600">{label}</span>
        {sub && <span className="block text-xs text-gray-500 mt-0.5">{sub}</span>}
      </span>
    </Tag>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="bg-white border border-dashed border-gray-300 rounded-lg px-6 py-12 text-center">
      {Icon && <Icon className="w-10 h-10 text-gray-400 mx-auto mb-3" />}
      <p className="font-semibold text-gray-900">{title}</p>
      {children && <p className="text-sm text-gray-600 mt-1 max-w-md mx-auto">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="h-12 bg-gray-50 border-b border-gray-200" />
          <div className="p-4 flex gap-4">
            <div className="w-24 h-24 bg-gray-200 rounded-md animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-1/3 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded-lg p-6 text-center">
      <p className="text-red-700 font-medium">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 text-sm text-sky-700 hover:underline inline-flex items-center gap-1">
          <RotateCw className="w-4 h-4" /> Try again
        </button>
      )}
    </div>
  );
}

export function OrderList({ orders, render, pageSize = 8 }) {
  return <PagedList items={orders} render={render} pageSize={pageSize} />;
}

function PagedList({ items, render, pageSize }) {
  const [shown, setShown] = useState(pageSize);
  useEffect(() => setShown(pageSize), [items, pageSize]);
  return (
    <div className="space-y-4">
      {items.slice(0, shown).map(render)}
      {items.length > shown && (
        <div className="text-center">
          <button onClick={() => setShown((n) => n + pageSize)} className="text-sm bg-white border border-gray-300 rounded-full px-5 py-2 hover:bg-gray-50">
            Show more ({items.length - shown} more)
          </button>
        </div>
      )}
    </div>
  );
}
