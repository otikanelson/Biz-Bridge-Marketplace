// Four-step progress bar: Requested → Accepted → Confirmed → Completed.
import { Check, X } from 'lucide-react';
import { STAGES } from './orders';

export default function OrderTracker({ stage, ended, endLabel }) {
  return (
    <ol className="flex items-center w-full max-w-md" aria-label="Order progress">
      {STAGES.map((label, i) => {
        const done = i <= stage && !(ended && i === stage + 1);
        const isEnd = ended && i === stage + 1;
        const last = i === STAGES.length - 1;
        return (
          <li key={label} className={`flex items-center ${last ? '' : 'flex-1'}`}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center border-2 ${
                  isEnd
                    ? 'bg-red-600 border-red-600 text-white'
                    : done
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-gray-300 text-transparent'
                }`}
              >
                {isEnd ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
              </span>
              <span className={`text-[11px] whitespace-nowrap ${isEnd ? 'text-red-700 font-medium' : done ? 'text-gray-900' : 'text-gray-400'}`}>
                {isEnd ? endLabel : label}
              </span>
            </div>
            {!last && <span className={`flex-1 h-0.5 mx-1 mb-5 ${i < stage && !ended ? 'bg-emerald-600' : i < stage ? 'bg-emerald-600' : 'bg-gray-200'}`} />}
          </li>
        );
      })}
    </ol>
  );
}
