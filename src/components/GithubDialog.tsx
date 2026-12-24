import { Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { githubNewFile, parseRepo, skillFile, skillPath, type Agent } from '../lib/library';
import type { Item } from '../lib/types';
import { Modal } from './Modal';

const REPO_KEY = 'prompt-skill-library:repo';

export function GithubDialog({ item, onClose, onNotice }: { item: Item; onClose: () => void; onNotice: (message: string) => void }) {
  const [input, setInput] = useState(() => localStorage.getItem(REPO_KEY) ?? '');
  const [agent, setAgent] = useState<Agent>('claude');
  const [touched, setTouched] = useState(false);
  const repo = parseRepo(input);
  const link = repo ? githubNewFile(item, repo, agent) : null;

  async function go() {
    if (!repo || !link) return;
    localStorage.setItem(REPO_KEY, repo);
    window.open(link.url, '_blank', 'noopener');
    if (link.prefilled) return onNotice('נפתח עמוד בגיטהאב. לוחצים שם על Commit כדי לשמור.');
    try {
      await navigator.clipboard.writeText(skillFile(item));
      onNotice('הסקיל ארוך, אז העתקנו אותו. מדביקים בעמוד שנפתח.');
    } catch {
      onNotice('הסקיל ארוך מדי לקישור. מורידים את הקובץ ומעלים אותו לגיטהאב.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([skillFile(item)], { type: 'text/markdown' }));
    Object.assign(document.createElement('a'), { href: url, download: 'SKILL.md' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <Modal title="שמירת הסקיל בפרויקט" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); setTouched(true); void go(); }}>
        <p className="explain">אחרי השמירה, הסוכן שעובד על הפרויקט ימצא את הסקיל לבד.</p>
        <fieldset>
          <legend>עם איזה סוכן עובדים?</legend>
          <div className="segments">{(['claude', 'codex'] as Agent[]).map((a) => (
            <label key={a}>
              <input type="radio" name="agent" checked={agent === a} onChange={() => setAgent(a)} />
              <span>{a === 'claude' ? 'קלוד קוד' : 'קודקס'}</span>
            </label>
          ))}</div>
        </fieldset>
        <div className="field">
          <label htmlFor="repo">הפרויקט בגיטהאב</label>
          <input id="repo" dir="ltr" value={input} autoFocus spellCheck={false} autoCapitalize="none" placeholder="owner/project"
            onChange={(e) => setInput(e.target.value)} onBlur={() => setTouched(true)} aria-invalid={touched && !repo} aria-describedby="repo-note" />
          <p id="repo-note" className={touched && !repo ? 'note error' : 'note'}>{touched && !repo ? 'מדביקים את כתובת הפרויקט, או שם משתמש ושם פרויקט' : 'אפשר להדביק את הכתובת המלאה'}</p>
        </div>
        <p className="path" dir="ltr">{skillPath(item, agent)}</p>
        <footer>
          <button type="button" className="button quiet" onClick={download}><Download size={18} strokeWidth={2} aria-hidden="true" />הורדת הקובץ</button>
          <button type="submit" className="button primary" aria-disabled={!repo}><ExternalLink size={18} strokeWidth={2} aria-hidden="true" />פתיחה בגיטהאב</button>
        </footer>
      </form>
    </Modal>
  );
}
