import { NavLink } from 'react-router';
import { navGroups } from '@/data/navigation';
import { Tooltip } from '@/components/ui';
import { cx } from '@/utils/cx';

/**
 * `auto` follows the viewport: icons only up to 1280px, full labels from there.
 * Labels hidden visually stay available to screen readers and appear as tooltips.
 */
export type NavMode = 'full' | 'rail' | 'auto';

const labelClass: Record<NavMode, string> = { full: '', rail: 'sr-only', auto: 'sr-only xl:not-sr-only' };
const layoutClass: Record<NavMode, string> = {
  full: 'px-3',
  rail: 'justify-center',
  auto: 'justify-center xl:justify-start xl:px-3',
};

export function NavLinks({ mode, railVisible, onNavigate }: { mode: NavMode; railVisible: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="grid gap-6">
      {navGroups.map((group) => (
        <div key={group.label}>
          <h2 className={cx('px-3 text-caption text-muted', { full: 'mb-2', rail: '', auto: 'xl:mb-2' }[mode])}>
            <span className={labelClass[mode]}>{group.label}</span>
          </h2>
          <ul className="grid gap-1">
            {group.items.map(({ path, label, icon: Icon }) => (
              <li key={path}>
                <Tooltip label={label} side="right" disabled={!railVisible} className="w-full">
                  <NavLink
                    to={path}
                    end={path === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'nav-item tap-target flex h-10 w-full items-center gap-3 rounded-md font-medium transition-colors',
                        layoutClass[mode],
                        isActive ? 'bg-accent/10 text-ink shadow-[inset_2px_0_0_var(--color-accent)] [&>svg]:text-accent' : 'text-muted hover:bg-card hover:text-ink',
                      )
                    }
                  >
                    <Icon aria-hidden size={20} className="shrink-0" />
                    <span className={cx('truncate', labelClass[mode])}>{label}</span>
                  </NavLink>
                </Tooltip>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
