import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Megaphone, PhoneCall, BarChart3,
  MessageSquareHeart, Zap, Circle
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/campaign',  icon: Megaphone,       label: 'Campaigns' },
  { to: '/phone',     icon: PhoneCall,       label: 'Phone Calls' },
  { to: '/live',      icon: PhoneCall,       label: 'Live Calls', live: true },
  { to: '/analytics', icon: BarChart3,       label: 'Analytics' },
  { to: '/feedback',  icon: MessageSquareHeart, label: 'Customer Feedback' },
];

export default function Sidebar() {
  return (
    <aside className="w-56 shrink-0 h-screen bg-white border-r border-slate-200 flex flex-col z-20">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-100 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
          <Zap size={16} className="text-white fill-white" />
        </div>
        <span className="font-bold text-slate-900 text-base tracking-tight">NexusCall</span>
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="section-title mt-1 mb-2">MAIN</p>
        {navItems.map(({ to, icon: Icon, label, badge, live }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              isActive ? 'nav-link-active flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-primary-50 text-primary-700 border-l-2 border-primary-600 transition-all duration-150'
                       : 'nav-link'
            }
          >
            <Icon size={17} />
            <span className="flex-1">{label}</span>
            {badge && (
              <span className="badge bg-primary-100 text-primary-700 text-xs px-1.5 py-0.5 rounded-full font-semibold">
                {badge}
              </span>
            )}
            {live && (
              <Circle size={8} className="text-emerald-500 fill-emerald-500 animate-pulse" />
            )}
          </NavLink>
        ))}
      </nav>

      {/* Account */}
      <div className="px-4 py-4 border-t border-slate-100 shrink-0">
        <p className="section-title mb-2">ACCOUNT</p>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
            SP
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">Local Workspace</p>
            <p className="text-xs text-slate-500 truncate">NexusCall Demo</p>
          </div>
          <Circle size={8} className="text-emerald-500 fill-emerald-500 ml-auto shrink-0" />
        </div>
      </div>
    </aside>
  );
}
