import { ArrowLeft, ChevronDown, LogOut, Search, Settings, SwatchBook } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Kbd, Menu } from '@/components/ui';
import { designSystemItem, findNavItem, groupLabel } from '@/data/navigation';
import { useLearner, useStore } from '@/hooks/useStore';
import { cx } from '@/utils/cx';
import { Avatar, BrandMark, ConceptTag } from './Brand';

const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K';

/** `compact` leaves it out on phones, either way up, where a workspace needs the height and has its own way back. */
export function TopBar({ onFind, compact = false }: { onFind: () => void; compact?: boolean }) {
  const { learner } = useLearner();
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const section = findNavItem(pathname);

  return (
    <header
      className={cx(
        'sticky top-0 z-30 h-16 shrink-0 items-center gap-2 border-b border-line bg-canvas/85 px-4 backdrop-blur-md md:gap-4 md:px-6 xl:px-8 short:static',
        compact ? 'hidden stacked:flex xl:flex' : 'flex',
      )}
    >
      <Link to="/" aria-label="Practice Intelligence, overview" className="tap-target flex items-center rounded-md md:hidden">
        <BrandMark />
      </Link>
      <ConceptTag className="md:hidden" />
      {/* Inside a section this leads back to it. At the top of one it names the group, since the page title says the rest. */}
      <div className="flex min-w-0 flex-1 items-center font-medium text-muted">
        {section && pathname !== section.path ? (
          <Link to={section.path} className="tap-target flex min-w-0 items-center gap-2 rounded-sm hover:text-ink">
            <ArrowLeft aria-hidden size={16} className="shrink-0" />
            <span className="truncate">{section.label}</span>
          </Link>
        ) : (
          <span className="truncate">{section && groupLabel(section)}</span>
        )}
      </div>

      <button
        type="button"
        onClick={onFind}
        aria-keyshortcuts="Control+K Meta+K"
        className="tap-target flex h-10 items-center justify-center gap-3 rounded-md px-3 text-muted transition-colors hover:bg-card hover:text-ink lg:w-64 lg:justify-start lg:border lg:border-control lg:bg-sidebar"
      >
        <Search aria-hidden size={16} />
        <span className="sr-only text-left lg:not-sr-only lg:flex-1">Find a page</span>
        <span aria-hidden className="hidden lg:block">
          <Kbd>{shortcut}</Kbd>
        </span>
      </button>

      <Menu
        label="Account"
        className="tap-target flex h-10 items-center gap-2 rounded-md px-1 font-medium transition-colors hover:bg-card lg:pr-2"
        trigger={
          <>
            <Avatar name={learner.name} />
            <span className="sr-only">Account: </span>
            <span className="sr-only lg:not-sr-only">{learner.name}</span>
            <ChevronDown aria-hidden size={16} className="hidden text-muted lg:block" />
          </>
        }
        header={
          <>
            <p className="font-semibold">{learner.name}</p>
            <p className="text-caption text-muted">{learner.role}</p>
          </>
        }
        items={[
          { label: 'Profile & Settings', icon: Settings, onSelect: () => navigate('/settings') },
          { label: designSystemItem.label, icon: SwatchBook, onSelect: () => navigate(designSystemItem.path) },
          { label: 'Switch learner', icon: LogOut, separated: true, onSelect: () => dispatch({ type: 'sign-out' }) },
        ]}
      />
    </header>
  );
}
