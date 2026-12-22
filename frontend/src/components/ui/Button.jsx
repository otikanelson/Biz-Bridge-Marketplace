// Buttons in the dashboard style: primary (yellow, like a checkout button), dark, outline, danger, link.
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-amber-400 hover:bg-amber-300 text-gray-900 border border-amber-500 shadow-sm',
  dark: 'bg-gray-900 hover:bg-gray-700 text-white border border-gray-900',
  outline: 'bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 shadow-sm',
  danger: 'bg-white hover:bg-red-50 text-red-700 border border-red-300',
  link: 'bg-transparent text-sky-700 hover:text-red-700 hover:underline border border-transparent px-0',
};

export default function Button({ variant = 'outline', size = 'md', loading = false, className = '', children, ...props }) {
  const sizes = { sm: 'text-xs px-3 py-1.5', md: 'text-sm px-4 py-2' };
  return (
    <button
      type="button"
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:opacity-60 disabled:cursor-not-allowed ${sizes[size]} ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
