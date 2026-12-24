import type { Draft, Item, Kind } from './types';

export type KindFilter = 'all' | Kind;

export function filterItems(items: Item[], query: string, kind: KindFilter, topic: string): Item[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    if (topic && item.topic !== topic) return false;
    const text = [item.title, item.topic, item.content, item.slug, item.description].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function topicsOf(items: Item[]): string[] {
  return [...new Set(items.map((item) => item.topic))].sort((a, b) => a.localeCompare(b, 'he'));
}

export type Errors = Partial<Record<keyof Draft, string>>;

export function validate(draft: Draft): Errors {
  const errors: Errors = {};
  if (!draft.title.trim()) errors.title = 'חסרה כותרת';
  if (!draft.topic.trim()) errors.topic = 'חסר נושא';
  if (!draft.content.trim()) errors.content = 'חסר תוכן';
  if (draft.kind === 'skill') {
    if (!draft.slug.trim()) errors.slug = 'חסר שם תיקייה';
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(draft.slug)) errors.slug = 'רק אותיות קטנות באנגלית, ספרות ומקפים';
    else if (draft.slug.length > 64) errors.slug = 'עד 64 תווים';
    if (!draft.description.trim()) errors.description = 'חסר תיאור: מתי להשתמש בסקיל';
  }
  return errors;
}

export type Agent = 'claude' | 'codex';
const FOLDERS: Record<Agent, string> = { claude: '.claude/skills', codex: '.agents/skills' };

export const skillPath = (item: Item, agent: Agent) => `${FOLDERS[agent]}/${item.slug}/SKILL.md`;

/** JSON.stringify נותן מחרוזת במירכאות שהיא גם YAML תקין, גם כשיש בתיאור נקודתיים. */
export const skillFile = (item: Item) =>
  `---\nname: ${item.slug}\ndescription: ${JSON.stringify(item.description.trim().replace(/\s+/g, ' '))}\n---\n\n${item.content.trim()}\n`;

export function parseRepo(input: string): string | null {
  const match = input
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/(\.git)?\/*$/, '')
    .match(/^([a-z\d](?:[a-z\d-]{0,38}))\/([\w.-]+)$/i);
  return match ? `${match[1]}/${match[2]}` : null;
}

const MAX_URL = 7000;

/** פותח בגיטהאב עמוד "קובץ חדש" שכבר מלא. בלי מפתחות: המשתמש מאשר את השמירה בעצמו. */
export function githubNewFile(item: Item, repo: string, agent: Agent): { url: string; prefilled: boolean } {
  const base = `https://github.com/${repo}/new/HEAD?filename=${encodeURIComponent(skillPath(item, agent))}`;
  const full = `${base}&value=${encodeURIComponent(skillFile(item))}`;
  return full.length <= MAX_URL ? { url: full, prefilled: true } : { url: base, prefilled: false };
}
