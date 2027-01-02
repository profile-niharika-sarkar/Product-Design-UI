/** The assistant's face. Violet belongs to it alone, so its words are never mistaken for the product's. */
export const AssistantMark = ({ size = 28, thinking = false }: { size?: number; thinking?: boolean }) => (
  <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className={`face shrink-0 ${thinking ? 'thinking' : ''}`}>
    <rect width="48" height="48" rx="13" className="fill-ai/20" />
    <g className="face-head">
      <path d="M24 13V8" className="stroke-ai-text" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="7" r="2.8" className="face-light fill-ai-text" />
      <rect x="6.500" y="21" width="4" height="9" rx="2" className="fill-ai" />
      <rect x="37.500" y="21" width="4" height="9" rx="2" className="fill-ai" />
      <rect x="10" y="13" width="28" height="25" rx="8" className="fill-ai" />
      <path d="M10 21a8 8 0 0 1 8-8h12a8 8 0 0 1 8 8v2H10z" className="fill-ink/20" />
      <rect x="14" y="18.500" width="20" height="13" rx="5" className="fill-canvas" />
      <ellipse cx="20" cy="25" rx="2" ry="3" className="face-eye fill-ink" />
      <ellipse cx="28" cy="25" rx="2" ry="3" className="face-eye fill-ink" />
      <path d="M20.500 34.700h7" className="stroke-canvas" strokeWidth="1.800" strokeLinecap="round" />
    </g>
  </svg>
);
