import { ChevronRight } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import SystemStatus from '../SystemStatus';

const titles = {
  '/dashboard': ['Dashboard',   []],
  '/campaign':  ['Campaigns', ['Outreach']],
  '/live':      ['Live Call',   ['Active Call']],
  '/phone':     ['Phone Calls', ['Twilio']],
  '/analytics': ['Analytics',  ['Call Analytics']],
  '/feedback':  ['Customer Feedback', ['Reviews']],
};

export default function TopBar() {
  const { pathname } = useLocation();
  const [title, crumbs] = titles[pathname] ?? ['NexusCall', []];

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-10">
      <div>
        <h1 className="text-base font-semibold text-slate-900">{title}</h1>
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <span>NexusCall</span>
          {crumbs.map((c) => (
            <span key={c} className="flex items-center gap-1">
              <ChevronRight size={11} />
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SystemStatus />
      </div>
    </header>
  );
}
