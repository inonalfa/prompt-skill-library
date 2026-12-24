import { ChevronDown, FolderUp, Pencil, Trash2 } from 'lucide-react';
import { skillFile } from '../lib/library';
import type { Item } from '../lib/types';
import { CopyButton } from './CopyButton';

/** מדגיש חלקים שצריך להשלים, כמו [שם המסך]. */
function Body({ text }: { text: string }) {
  return text.split(/(\[[^\]\n]+\])/g).map((part, i) =>
    /^\[[^\]\n]+\]$/.test(part) ? <mark key={i}>{part}</mark> : part,
  );
}

interface Props {
  item: Item;
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onGithub: () => void;
  onError: (message: string) => void;
}

export function ItemCard({ item, open, onToggle, onEdit, onDelete, onGithub, onError }: Props) {
  const skill = item.kind === 'skill';
  return (
    <article className="card" data-open={open} data-kind={item.kind} style={{ viewTransitionName: `card-${CSS.escape(item.id)}` }}>
      <div className="tab"><span>{skill ? 'סקיל' : 'פרומפט'}</span><i aria-hidden="true" /><bdi>{item.topic}</bdi></div>
      <div className="sheet">
        <h2>
          <button type="button" className="opener" aria-expanded={open} aria-controls={`body-${item.id}`} onClick={onToggle}>
            <bdi>{item.title}</bdi>
            <ChevronDown size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </h2>
        {skill && <p className="when"><bdi>{item.description}</bdi></p>}
        <div className="body" id={`body-${item.id}`} dir="auto"><Body text={item.content} /></div>
        <div className="actions">
          <CopyButton text={skill ? skillFile(item) : item.content} label={item.title} onError={onError} />
          {skill && (
            <button type="button" className="button quiet" onClick={onGithub}>
              <FolderUp size={18} strokeWidth={2} aria-hidden="true" />שמירה בגיטהאב
            </button>
          )}
          {open && (
            <span className="more">
              <button type="button" className="icon" aria-label={`עריכת ${item.title}`} title="עריכה" onClick={onEdit}><Pencil size={18} strokeWidth={2} /></button>
              <button type="button" className="icon" aria-label={`מחיקת ${item.title}`} title="מחיקה" onClick={onDelete}><Trash2 size={18} strokeWidth={2} /></button>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
