import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link } from 'react-router';
import { IconButton } from '@/components/ui';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useLearner, useStore } from '@/hooks/useStore';
import { cx } from '@/utils/cx';
import { Brand, BrandMark } from './Brand';
import { NavLinks } from './NavLinks';

/** `rail` forces icons only, for pages that need the width. */
export function Sidebar({ rail: forced = false }: { rail?: boolean }) {
  const { sidebarCollapsed: preferred } = useLearner().preferences;
  const sidebarCollapsed = preferred || forced;
  const { dispatch } = useStore();
  const wide = useMediaQuery('(min-width: 80rem)');
  const rail = sidebarCollapsed || !wide;

  return (
    <aside
      className={cx(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-sidebar md:flex',
        sidebarCollapsed ? 'w-18' : 'w-18 xl:w-64',
      )}
    >
      <Link to="/" className={cx('flex h-16 shrink-0 items-center rounded-md -outline-offset-4', rail ? 'justify-center' : 'px-5')}>
        {rail ? <BrandMark /> : <Brand />}
        <span className="sr-only">{rail ? 'KodeKloud Practice Intelligence, go to Overview' : ', go to Overview'}</span>
      </Link>
      <div className="relative min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <NavLinks mode={sidebarCollapsed ? 'rail' : 'auto'} railVisible={rail} />
      </div>
      <div className={cx('hidden border-t border-line py-4', !forced && 'xl:block', rail ? 'px-4' : 'px-3.5')}>
        {!rail && (
          <p className="mb-3 px-2.5 text-caption text-muted">Independent concept. Not an official KodeKloud product.</p>
        )}
        <IconButton
          icon={rail ? PanelLeftOpen : PanelLeftClose}
          label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!rail}
          onClick={() => dispatch({ type: 'set-preferences', changes: { sidebarCollapsed: !sidebarCollapsed } })}
        />
      </div>
    </aside>
  );
}
