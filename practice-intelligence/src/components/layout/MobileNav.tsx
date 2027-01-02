import { Menu as MenuIcon } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { Modal } from '@/components/ui';
import { findNavItem, mobileItems } from '@/data/navigation';
import { cx } from '@/utils/cx';
import { NavLinks } from './NavLinks';

const item = 'nav-item flex h-16 w-full flex-col items-center justify-center gap-1 text-tabbar font-medium -outline-offset-2 short:min-[37.5rem]:h-12 short:min-[37.5rem]:flex-row short:min-[37.5rem]:gap-2';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const section = findNavItem(useLocation().pathname);
  const inMore = section && !mobileItems.includes(section);

  return (
    <>
      <nav
        aria-label="Quick"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sidebar pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
      >
        <ul className="grid grid-cols-5">
          {mobileItems.map(({ path, label, shortLabel, icon: Icon }) => (
            <li key={path}>
              <NavLink to={path} end={path === '/'} className={({ isActive }) => cx(item, isActive ? 'text-accent-text' : 'text-muted')}>
                <Icon aria-hidden size={20} />
                {shortLabel ?? label}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className={cx(item, inMore ? 'text-accent-text' : 'text-muted')}
            >
              <MenuIcon aria-hidden size={20} />
              More
            </button>
          </li>
        </ul>
      </nav>
      <Modal open={open} onClose={() => setOpen(false)} title="All pages" placement="drawer">
        <div className="-mx-3">
          <NavLinks mode="full" railVisible={false} onNavigate={() => setOpen(false)} />
        </div>
        <p className="mt-8 text-caption text-muted">Independent concept. Not an official KodeKloud product.</p>
      </Modal>
    </>
  );
}
