import { useState, type FormEvent, type ReactNode } from 'react';
import { validate, type Errors } from '../lib/library';
import type { Draft, Item, Kind } from '../lib/types';
import { Modal } from './Modal';

const EMPTY: Draft = { kind: 'prompt', title: '', topic: '', content: '', slug: '', description: '' };
type Field = keyof Errors;
const NAMES: Record<Field, string> = { kind: 'סוג', title: 'כותרת', topic: 'נושא', content: 'תוכן', slug: 'שם תיקייה', description: 'מתי להשתמש' };

export function Editor({ item, topics, onSave, onClose }: { item?: Item; topics: string[]; onSave: (draft: Draft) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Draft>(() => {
    if (!item) return EMPTY;
    const { id: _id, createdAt: _createdAt, ...rest } = item;
    return rest;
  });
  const [touched, setTouched] = useState<ReadonlySet<Field>>(new Set());
  const errors = validate(draft);
  const missing = Object.keys(errors) as Field[];
  const set = (field: Field, value: string) => setDraft((d) => ({ ...d, [field]: value }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (missing.length === 0) return onSave(draft);
    setTouched(new Set(Object.keys(errors) as Field[]));
    event.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errors)[0]}"]`)?.focus();
  }

  const props = (field: Field) => ({
    name: field, id: `field-${field}`, value: draft[field],
    onChange: (e: { target: { value: string } }) => set(field, e.target.value),
    onBlur: () => setTouched((t) => new Set(t).add(field)),
    'aria-invalid': touched.has(field) && !!errors[field],
    'aria-describedby': `note-${field}`,
  });
  const field = (name: Field, label: string, hint: string, control: ReactNode) => {
    const error = touched.has(name) ? errors[name] : undefined;
    return (
      <div className="field">
        <label htmlFor={`field-${name}`}>{label}</label>
        {control}
        <p id={`note-${name}`} className={error ? 'note error' : 'note'}>{error ?? hint}</p>
      </div>
    );
  };

  return (
    <Modal title={item ? 'עריכת פריט' : 'פריט חדש'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <fieldset>
          <legend>סוג הפריט</legend>
          <div className="segments">{(['prompt', 'skill'] as Kind[]).map((kind) => (
            <label key={kind}>
              <input type="radio" name="kind" checked={draft.kind === kind} onChange={() => set('kind', kind)} />
              <span>{kind === 'prompt' ? 'פרומפט' : 'סקיל'}</span>
            </label>
          ))}</div>
        </fieldset>
        <p className="explain">{draft.kind === 'prompt' ? 'בקשה שמעתיקים ומדביקים לסוכן.' : 'הוראות קבועות שהסוכן טוען לבד כשהמשימה מתאימה.'}</p>
        <div className="pair">
          {field('title', 'כותרת', 'שם קצר שקל למצוא', <input {...props('title')} dir="auto" autoFocus maxLength={80} />)}
          {field('topic', 'נושא', 'בוחרים קיים או כותבים חדש', <><input {...props('topic')} dir="auto" list="topics" maxLength={30} /><datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></>)}
        </div>
        {draft.kind === 'skill' && (
          <div className="pair">
            {field('slug', 'שם התיקייה', 'באנגלית, למשל release-note', <input {...props('slug')} dir="ltr" autoCapitalize="none" spellCheck={false} />)}
            {field('description', 'מתי להשתמש', 'לפי זה הסוכן מחליט אם לטעון', <input {...props('description')} dir="auto" maxLength={500} />)}
          </div>
        )}
        {field('content', draft.kind === 'prompt' ? 'הפרומפט' : 'ההוראות', 'מה שמשתנה בכל פעם כותבים בסוגריים מרובעים', <textarea {...props('content')} dir="auto" rows={8} />)}
        <footer>
          <p className="reason" aria-live="polite">{missing.length ? `נשאר למלא: ${missing.map((f) => NAMES[f]).join(', ')}` : 'הכול מוכן לשמירה'}</p>
          <button type="button" className="button quiet" onClick={onClose}>ביטול</button>
          <button type="submit" className="button primary" aria-disabled={missing.length > 0}>שמירה</button>
        </footer>
      </form>
    </Modal>
  );
}
