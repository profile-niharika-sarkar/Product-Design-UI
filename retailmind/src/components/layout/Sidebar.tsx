import { motion } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { Logo } from '@/components/brand/Logo.tsx';
import { Tooltip } from '@/components/ui/tooltip.tsx';
import { cn } from '@/lib/cn.ts';
import { duration, ease, t } from '@/motion/tokens.ts';
import { NAV, navItemFor } from './nav.ts';

export function NavList({ collapsed = false, onNavigate, idPrefix }: { collapsed?: boolean; onNavigate?: () => void; idPrefix: string }) {
  const { can } = useAuth();
  const { pathname } = useLocation();
  const active = navItemFor(pathname);
  const groups = [...new Set(NAV.map((n) => n.group))];
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g}>
          {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[#94A3B8]">{g}</p>}
          <ul className="flex flex-col gap-0.5">
            {NAV.filter((n) => n.group === g && can(n.permission)).map((n) => {
              const isActive = active?.to === n.to;
              const link = (
                <NavLink
                  to={n.to}
                  end={n.to === '/app'}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex h-9 items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-accent',
                    isActive ? 'text-white' : 'text-white/60 hover:bg-white/5 hover:text-white',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`${idPrefix}-nav-active`}
                      className="absolute inset-0 rounded-[var(--radius-md)] bg-brand ring-1 ring-accent/20"
                      transition={t.layout}
                    >
                      <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" />
                    </motion.span>
                  )}
                  <n.icon className={cn('relative size-[18px] shrink-0', isActive && 'text-accent')} aria-hidden />
                  {!collapsed && <span className="relative truncate">{n.label}</span>}
                  {collapsed && <span className="sr-only">{n.label}</span>}
                </NavLink>
              );
              return <li key={n.to}>{collapsed ? <Tooltip content={n.label} side="right">{link}</Tooltip> : link}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <motion.aside
      className="sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden bg-ink lg:flex"
      initial={{ x: -24, opacity: 0, width: collapsed ? 72 : 248 }}
      animate={{ x: 0, opacity: 1, width: collapsed ? 72 : 248 }}
      transition={{ x: { duration: duration.dashboard, ease: ease.out }, opacity: { duration: duration.page }, width: { duration: duration.page, ease: ease.inOut } }}
    >
      <div className={cn('flex h-16 items-center px-5', collapsed && 'justify-center px-0')}>
        <Logo collapsed={collapsed} tone="light" />
      </div>
      <div className={cn('scrollbar-thin flex-1 overflow-y-auto px-3 pb-4 pt-2', collapsed && 'px-2')}>
        <NavList collapsed={collapsed} idPrefix="desktop" />
      </div>
      <div className={cn('border-t border-white/10 p-3', collapsed && 'flex justify-center')}>
        <button
          onClick={onToggle}
          className="flex h-9 w-full items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-accent"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <PanelLeftOpen className="mx-auto size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </motion.aside>
  );
}
