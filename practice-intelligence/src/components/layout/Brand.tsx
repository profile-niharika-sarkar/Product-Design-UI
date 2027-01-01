/** The product's own mark: a prompt in a tile. Deliberately not KodeKloud's logo. */
export const BrandMark = ({ size = 32 }: { size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className="shrink-0">
    <rect width="32" height="32" rx="8" className="fill-accent" />
    <path d="M9 10l6 6-6 6M17 22h7" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-accent-ink" />
  </svg>
);

export const BrandName = () => (
  <span className="grid leading-tight">
    <span className="text-caption text-muted">KodeKloud concept</span>
    <span className="font-semibold">Practice Intelligence</span>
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
