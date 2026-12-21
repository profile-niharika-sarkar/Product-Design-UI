import { useMemo } from 'react';
import { buildLayout, normalizeResume } from '@resumeiq/shared';

const pt = (n) => `calc(var(--pt) * ${n})`;
const FONTS = { helvetica: 'Helvetica, Arial, "Liberation Sans", sans-serif', times: '"Times New Roman", Times, "Liberation Serif", serif' };

function Block({ b, t, first }) {
  const base = { fontSize: pt(t.base), lineHeight: t.lineHeight };
  const muted = `#${t.muted}`;
  switch (b.type) {
    case 'name': return <p style={{ ...base, fontSize: pt(t.nameSize), fontWeight: 700, lineHeight: 1.2, color: `#${t.nameColor}`, textAlign: t.nameAlign }}>{b.text}</p>;
    case 'headline': return <p style={{ ...base, fontSize: pt(t.base + 1.5), marginTop: pt(2), color: muted, textAlign: t.nameAlign }}>{b.text}</p>;
    case 'contact': return <p style={{ ...base, fontSize: pt(t.base - 0.5), marginTop: pt(2), color: muted, textAlign: t.nameAlign }}>{b.text}</p>;
    case 'heading': return <p style={{ ...base, fontSize: pt(t.headingSize), fontWeight: 700, lineHeight: 1.35, color: `#${t.accent}`, marginTop: first ? 0 : pt(t.sectionGap), marginBottom: pt(t.headingRule ? 5 : 2), borderBottom: t.headingRule ? `max(1px, ${pt(0.6)}) solid #${t.accent}` : 0 }}>{b.text}</p>;
    case 'entry': return (
      <div style={{ ...base, marginTop: pt(5) }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: pt(12) }}><span style={{ fontWeight: 700, fontSize: pt(t.base + 0.5) }}>{b.title}</span><span style={{ color: muted, whiteSpace: 'nowrap' }}>{b.right}</span></div>
        {b.subtitle && <div style={{ color: muted }}>{b.subtitle}</div>}
      </div>
    );
    case 'meta': return <p style={{ ...base, marginTop: pt(1.5) }}><b>{b.label}: </b>{b.text}</p>;
    case 'bullet': return <p style={{ ...base, marginTop: pt(1.5), paddingLeft: pt(12), position: 'relative' }}><span style={{ position: 'absolute', left: pt(2), color: `#${t.accent}` }}>•</span>{b.text}</p>;
    default: return <p style={{ ...base, marginTop: pt(1.5) }}>{b.text}</p>;
  }
}

/** On-screen rendering of the same layout the PDF and DOCX writers use. */
export default function ResumePreview({ resume, template, className }) {
  const { template: t, blocks } = useMemo(() => buildLayout(normalizeResume(resume), template), [resume, template]);
  return (
    <div className={`paper-frame ${className ?? ''}`}>
      <article aria-label="Resume preview" className="paper" style={{ padding: pt(t.margin), color: `#${t.text}`, fontFamily: FONTS[t.font] }}>
        {blocks.length ? blocks.map((b, i) => <Block key={i} b={b} t={t} first={i === 0} />) : <p style={{ fontSize: pt(11) }}>Your resume will appear here as you add content.</p>}
      </article>
    </div>
  );
}
