import React, { useState } from 'react';
import { ChevronUp } from 'lucide-react';

/**
 * Demo Banner Component
 * Spec 4: Displays when user is logged in with demo account
 */
const DemoBanner = ({ onCreateAccount, onExit }) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <div className="bg-blue-100 border-b border-blue-300 p-2">
        <button
          onClick={() => setCollapsed(false)}
          className="text-xs text-gray-500 hover:text-gray-700"
        >
          Demo ▶
        </button>
      </div>
    );
  }

  return (
    <div className="bg-blue-100 border-b border-blue-300 p-3">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm text-blue-900">
            You're using the shared demo customer account. Activity resets daily and other visitors may see it.
          </p>
        </div>
        <div className="flex gap-2 items-center whitespace-nowrap">
          <button
            onClick={onCreateAccount}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1 rounded hover:bg-blue-200 transition"
          >
            Create my own account
          </button>
          <button
            onClick={onExit}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1 rounded hover:bg-blue-200 transition"
          >
            Exit demo
          </button>
          <button
            onClick={() => setCollapsed(true)}
            className="text-blue-600 hover:text-blue-800 p-1 transition"
            title="Collapse"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DemoBanner;
