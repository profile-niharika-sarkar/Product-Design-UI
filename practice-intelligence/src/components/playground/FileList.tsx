import { FileCode, Pencil } from 'lucide-react';

export const FileList = ({ files, onOpen }: { files: string[]; onOpen: (name: string) => void }) => (
  <section className="grid gap-2">
    <h3 className="font-semibold">Files</h3>
    {files.length === 0 ? (
      <p className="text-muted">This folder is empty. Reset brings the original files back.</p>
    ) : (
      <ul className="grid gap-1">
        {files.map((name) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => onOpen(name)}
              className="tap-target flex h-10 w-full items-center gap-2 rounded-md border border-line px-3 text-left transition-colors hover:border-control hover:bg-raised"
            >
              <FileCode aria-hidden size={16} className="shrink-0 text-muted" />
              <span className="sr-only">Edit </span>
              <span className="min-w-0 flex-1 truncate font-mono text-terminal">{name}</span>
              <Pencil aria-hidden size={14} className="shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
);
