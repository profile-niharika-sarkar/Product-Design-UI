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

/** A learner as the same playing piece that stands for them in every picture. The one on call wears a headset. */
export const Avatar = ({ name, size = 36 }: { name: string; size?: number }) => {
  const onCall = name.charCodeAt(0) % 2 === 0;
  const body = onCall ? 'var(--color-info)' : 'var(--color-accent)';
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="avatar shrink-0 overflow-hidden rounded-full border border-control bg-sky-dusk" style={{ '--c': body }}>
      <circle cx="24" cy="30" r="22" fill="var(--c)" opacity="0.18" />
      <g className="face-head">
        <path d="M10 50c0-9 6-10 8.500-20h11C32 40 38 41 38 50z" fill="color-mix(in srgb, var(--c) 72%, black)" />
        <path d="M24 30h5.500C32 40 38 41 38 50H24z" fill="color-mix(in srgb, var(--c) 48%, black)" />
        <ellipse cx="24" cy="30" rx="8.500" ry="3.500" fill="var(--c)" />
        <circle cx="24" cy="19" r="11" fill="color-mix(in srgb, var(--c) 78%, black)" />
        <circle cx="22.500" cy="17.500" r="9" fill="var(--c)" />
        <ellipse cx="19" cy="18.500" rx="1.500" ry="2.300" className="face-eye fill-canvas" />
        <ellipse cx="26" cy="18.500" rx="1.500" ry="2.300" className="face-eye fill-canvas" />
        <path d="M19.500 23.500q3 2.400 6 0" className="fill-none stroke-canvas" strokeWidth="1.500" strokeLinecap="round" />
        {onCall ? (
          <path d="M12.500 19a11.500 11.500 0 0 1 23 0M12.500 17v6M35.500 17v6M35.500 23q0 4.500-7 4.500" className="fill-none stroke-ink" strokeWidth="2.400" strokeLinecap="round" />
        ) : (
          <path d="M24 5l11 4.500L24 14 13 9.500zM35 9.500v6" className="fill-ink stroke-ink" strokeWidth="1.400" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  );
};
