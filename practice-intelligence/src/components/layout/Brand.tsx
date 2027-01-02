import { useId } from 'react';
import { cx } from '@/utils/cx';
import { cloudPath, wordPath } from './kodekloudLogo';

function Logo({ word, height, className }: { word: boolean; height: number; className?: string }) {
  const gradient = useId();
  const width = word ? 157 : 42;
  return (
    <svg aria-hidden viewBox={`14 14 ${width} 26`} height={height} width={(height * width) / 26} className={cx('shrink-0', className)}>
      <path fillRule="evenodd" clipRule="evenodd" d={cloudPath} fill={`url(#${gradient})`} />
      {word && <path fillRule="evenodd" clipRule="evenodd" d={wordPath} className="fill-ink" />}
      <defs>
        <linearGradient id={gradient} x1="54.6364" y1="14.7626" x2="22.3263" y2="46.6964" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A5FECB" />
          <stop offset="0.483932" stopColor="#12D8FA" />
          <stop offset="1" stopColor="#1FA2FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** The cloud alone, where there is no room for the name. */
export const BrandMark = ({ height = 24 }: { height?: number }) => <Logo word={false} height={height} />;

/** Goes wherever the logo does, so that nobody takes this for KodeKloud's own product. */
export const ConceptTag = ({ className }: { className?: string }) => (
  <span className={cx('rounded-sm border border-control px-1.5 text-caption text-muted', className)}>Concept</span>
);

export const Brand = ({ large = false }: { large?: boolean }) => (
  <span className="grid gap-1">
    <span className="sr-only">KodeKloud </span>
    <span className="flex items-center gap-2">
      <Logo word height={large ? 30 : 22} />
      <ConceptTag />
    </span>
    <span className={cx('text-muted', large ? 'text-reading pl-13' : 'pl-10 text-caption')}>Practice Intelligence</span>
  </span>
);

export const Avatar = ({ name }: { name: string }) => (
  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-info/20 text-caption font-semibold text-info-text">
    {name
      .split(' ')
      .map((part) => part[0])
      .join('')}
  </span>
);
