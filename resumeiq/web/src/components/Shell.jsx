import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { Briefcase, FileText, Gauge, LayoutDashboard, LayoutTemplate, LogOut, Menu, ScanSearch, Settings, Sparkles, X } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { supabase } from '../lib/supabase.js';
import { cx, useFeedback } from './ui.jsx';

const NAV = [
  ['/dashboard', 'Dashboard', LayoutDashboard], ['/master', 'Master Resume', FileText], ['/create', 'Create Tailored Resume', Sparkles],
  ['/jobs', 'JD Analyzer', ScanSearch], ['/ats', 'ATS Analysis', Gauge], ['/applications', 'Saved Applications', Briefcase],
  ['/templates', 'Resume Templates', LayoutTemplate], ['/settings', 'Settings', Settings],
];

export const Logo = ({ light }) => (
  <span className={cx('flex items-center gap-2.5 text-lg font-bold tracking-tight', light && 'text-white')}><img src="/favicon.svg" alt="" className={cx('size-8', light && 'rounded-lg ring-1 ring-white/25')} />ResumeIQ</span>
);

export default function Shell() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { fail } = useFeedback();
  const navigate = useNavigate();
  const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) fail(error); else navigate('/login');
  };
  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-granite px-4 lg:hidden">
        <Logo light />
        <button type="button" className="flex size-10 items-center justify-center text-white" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={cx('fixed inset-y-0 left-0 z-40 w-64 flex-col overflow-y-auto bg-granite px-3 py-5 text-white lg:flex', open ? 'flex' : 'hidden')}>
        <Link to="/dashboard" className="mb-6 rounded-lg px-2" onClick={() => setOpen(false)}><Logo light /></Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => cx('flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-ash', isActive ? 'bg-white/15 font-semibold' : 'hover:bg-white/8')}>
              <Icon size={18} className="text-ash" aria-hidden />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 border-t border-white/20 pt-4">
          <p className="truncate px-3 text-[13px]" title={user.email}>{user.email}</p>
          <button type="button" onClick={signOut} className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-white/8 focus-visible:outline-ash"><LogOut size={18} className="text-ash" aria-hidden />Log out</button>
        </div>
      </aside>
      <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><Outlet /></main>
    </div>
  );
}
