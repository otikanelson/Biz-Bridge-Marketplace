// Shown while someone is using the shared "Try as a customer" account.
import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

const DemoBanner = ({ onCreateAccount, onExit }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-sky-50 border-b border-sky-200 text-sky-950">
      <div className="container mx-auto px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
        <Info className="w-4 h-4 shrink-0 text-sky-700" />
        <p className="flex-1 min-w-[12rem]">
          {collapsed ? 'Demo account' : "You're using the shared demo customer account. It resets daily and other visitors may see its activity."}
        </p>
        {!collapsed && (
          <span className="flex gap-3 font-semibold">
            <button onClick={onCreateAccount} className="text-sky-800 hover:underline">Create my own account</button>
            <button onClick={onExit} className="text-sky-800 hover:underline">Exit demo</button>
          </span>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="p-1 rounded text-sky-700 hover:bg-sky-100"
          aria-label={collapsed ? 'Expand demo banner' : 'Collapse demo banner'}
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

export default DemoBanner;
