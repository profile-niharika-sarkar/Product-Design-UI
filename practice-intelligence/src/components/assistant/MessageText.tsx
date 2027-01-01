import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Code } from '@/components/ui';
import { CommandLine } from './CommandLine';

/** `code`, **bold** and [links](/to/our/pages). A link to anywhere else is shown as plain text. */
const inline = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((part, index) => {
    if (part.startsWith('`') && part.length > 2) return <Code key={index}>{part.slice(1, -1)}</Code>;
    if (part.startsWith('**') && part.length > 4) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!link) return part;
    return /^\/(?!\/)/.test(link[2]!) ? (
      <Link key={index} to={link[2]!} className="font-medium text-accent-text underline underline-offset-4">
        {link[1]}
      </Link>
    ) : (
      link[1]
    );
  });

/** Hides a marker whose other half hasn't arrived yet, so replies don't flicker while streaming. */
function settled(text: string) {
  const start = text.lastIndexOf('\n') + 1;
  let line = text.slice(start);
  for (const marker of ['**', '`']) {
    if (!line.startsWith('```') && line.split(marker).length % 2 === 0) line = line.slice(0, line.lastIndexOf(marker));
  }
  return text.slice(0, start) + line.replace(/\[[^\]]*(\]\([^)]*|\])?$/, '');
}

function Block({ text }: { text: string }) {
  const lines = text.split('\n');
  const marker = [/^- /, /^\d+\. /].find((pattern) => lines.every((line) => pattern.test(line)));
  if (!marker) return <p className="whitespace-pre-line">{inline(text)}</p>;
  const List = marker.source.includes('-') ? 'ul' : 'ol';
  return (
    <List className={`grid gap-1 pl-5 marker:text-muted ${List === 'ul' ? 'list-disc' : 'list-decimal'}`}>
      {lines.map((line, index) => (
        <li key={index}>{inline(line.replace(marker, ''))}</li>
      ))}
    </List>
  );
}

/** The part of Markdown the assistant uses. Built as elements, never as HTML, so a reply can't inject anything. */
export function MessageText({ text, streaming = false, onUse }: { text: string; streaming?: boolean; onUse?: (command: string) => void }) {
  // Every second part is inside a fence; an unfinished fence runs to the end.
  const parts = (streaming ? settled(text) : text).split(/^```/m);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {parts.map((part, index) => {
        if (index % 2 === 0) {
          return part.split(/\n{2,}/).map((block, inner) => block.trim() && <Block key={`${index}-${inner}`} text={block.trim()} />);
        }
        const [language, ...code] = part.trimEnd().split('\n');
        if (language === 'bash') {
          return (
            <div key={index} className="grid grid-cols-1 gap-2">
              {code.map((command) => (
                <CommandLine key={command} command={command} onUse={onUse} />
              ))}
            </div>
          );
        }
        return (
          <p key={index} className="border-l-2 border-control pl-3 font-mono text-terminal [overflow-wrap:anywhere] text-muted">
            {code.join('\n')}
          </p>
        );
      })}
    </div>
  );
}
