import { Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Editor } from './components/Editor';
import { GithubDialog } from './components/GithubDialog';
import { ItemCard } from './components/ItemCard';
import { filterItems, topicsOf, type KindFilter } from './lib/library';
import { store } from './lib/store';
import type { Draft, Item } from './lib/types';

const KINDS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: 'הכול' },
  { value: 'prompt', label: 'פרומפטים' },
  { value: 'skill', label: 'סקילים' },
];
type Dialog = { type: 'edit'; item?: Item } | { type: 'github'; item: Item } | null;
type Notice = { id: number; text: string; undo?: () => void } | null;

function morph(update: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  document.startViewTransition(() => flushSync(update));
}

export function App() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<KindFilter>('all');
  const [topic, setTopic] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const search = useRef<HTMLInputElement>(null);

  const load = () => store.list().then((list) => { setItems(list); setFailed(false); }, () => setFailed(true));
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.undo ? 8000 : 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || dialog || (e.target as HTMLElement).matches('input, textarea')) return;
      e.preventDefault();
      search.current?.focus();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [dialog]);

  const topics = useMemo(() => topicsOf(items ?? []), [items]);
  const activeTopic = topics.includes(topic) ? topic : '';
  const visible = useMemo(() => filterItems(items ?? [], query, kind, activeTopic), [items, query, kind, activeTopic]);
  const filtered = !!(query || kind !== 'all' || activeTopic);

  const say = (text: string, undo?: () => void) => setNotice({ id: Date.now(), text, undo });
  const clear = () => { setQuery(''); setKind('all'); setTopic(''); };

  /** מעדכן מיד את המסך, ואם השמירה נכשלה מחזיר את המצב השמור ואומר זאת. */
  function commit(next: Item[], action: Promise<void>) {
    setItems(next);
    action.catch(() => { void load(); say('השמירה נכשלה, והשינוי בוטל. נסו שוב.'); });
  }

  function saveDraft(draft: Draft, existing?: Item) {
    const skill = draft.kind === 'skill';
    const item: Item = {
      ...draft,
      title: draft.title.trim(), topic: draft.topic.trim(), content: draft.content.trim(),
      slug: skill ? draft.slug : '', description: skill ? draft.description.trim() : '',
      id: existing?.id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const list = items ?? [];
    commit(existing ? list.map((i) => (i.id === item.id ? item : i)) : [item, ...list], store.save(item));
    setDialog(null);
    if (!existing) clear();
    setOpenId(item.id);
    say(existing ? 'השינויים נשמרו' : 'נוסף לספרייה');
  }

  function remove(item: Item) {
    const before = items ?? [];
    commit(before.filter((i) => i.id !== item.id), store.remove(item.id));
    setOpenId(null);
    say(`"${item.title}" נמחק`, () => {
      setNotice(null);
      setItems((now) => [...(now ?? []), item].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      store.save(item).catch(() => { void load(); say('השחזור נכשל. נסו שוב.'); });
    });
  }

  return (
    <>
      <header className="top">
        <div className="bar">
          <h1>הספרייה שלי</h1>
          <label className="search">
            <Search size={20} strokeWidth={2} aria-hidden="true" />
            <input ref={search} type="search" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש פרומפט או סקיל" aria-label="חיפוש בספרייה" />
            {query && <button type="button" className="icon" aria-label="ניקוי החיפוש" onClick={() => { setQuery(''); search.current?.focus(); }}><X size={18} strokeWidth={2} /></button>}
          </label>
          <button type="button" className="button primary add" onClick={() => setDialog({ type: 'edit' })}><Plus size={20} strokeWidth={2} aria-hidden="true" />פריט חדש</button>
        </div>
      </header>
      <main>
        <div className="filters">
          <div className="segments" role="group" aria-label="סוג">
            {KINDS.map((k) => <button key={k.value} type="button" aria-pressed={kind === k.value} onClick={() => setKind(k.value)}>{k.label}</button>)}
          </div>
          <div className="topics" role="group" aria-label="נושא">
            {topics.map((t) => <button key={t} type="button" aria-pressed={activeTopic === t} onClick={() => setTopic(activeTopic === t ? '' : t)}>{t}</button>)}
          </div>
          {items && <p className="count" aria-live="polite">{visible.length === 1 ? 'פריט אחד' : `${visible.length} פריטים`}</p>}
        </div>
        {failed ? (
          <section className="empty" role="alert"><h2>לא הצלחנו לטעון את הספרייה</h2><p>המידע לא נמחק. בודקים את החיבור ומנסים שוב.</p><button type="button" className="button primary" onClick={() => void load()}>ניסיון נוסף</button></section>
        ) : !items ? (
          <div className="grid" aria-busy="true" aria-label="הספרייה נטענת">{[1, 2, 3].map((n) => <div key={n} className="skeleton"><i /><i /><i /><i /></div>)}</div>
        ) : visible.length ? (
          <div className="grid">
            {visible.map((item) => (
              <ItemCard key={item.id} item={item} open={openId === item.id} onError={say}
                onToggle={() => morph(() => setOpenId(openId === item.id ? null : item.id))}
                onEdit={() => setDialog({ type: 'edit', item })} onDelete={() => remove(item)} onGithub={() => setDialog({ type: 'github', item })} />
            ))}
          </div>
        ) : filtered ? (
          <section className="empty"><h2>אין פריטים שמתאימים לחיפוש</h2><p>אפשר לנסות מילה אחרת או להציג את כל הספרייה.</p><button type="button" className="button quiet" onClick={clear}>הצגת הכול</button></section>
        ) : (
          <section className="empty"><h2>הספרייה מחכה לפרומפט הראשון</h2><p>שומרים כאן בקשה שעבדה לכם טוב, ובפעם הבאה מעתיקים אותה בלחיצה.</p><button type="button" className="button primary" onClick={() => setDialog({ type: 'edit' })}>הוספת פריט</button></section>
        )}
      </main>
      {dialog?.type === 'edit' && <Editor item={dialog.item} topics={topics} onClose={() => setDialog(null)} onSave={(draft) => saveDraft(draft, dialog.item)} />}
      {dialog?.type === 'github' && <GithubDialog item={dialog.item} onClose={() => setDialog(null)} onNotice={(text) => { setDialog(null); say(text); }} />}
      <div className="toasts" role="status">
        {notice && (
          <div className="toast" key={notice.id}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <span>{notice.text}</span>
            {notice.undo && <button type="button" onClick={notice.undo}>ביטול המחיקה</button>}
          </div>
        )}
      </div>
    </>
  );
}
