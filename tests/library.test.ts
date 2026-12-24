import { beforeEach, describe, expect, it } from 'vitest';
import { filterItems, githubNewFile, parseRepo, skillFile, skillPath, validate } from '../src/lib/library';
import { seed } from '../src/lib/seed';
import { createLocalStore } from '../src/lib/store';

const skill = seed.find((i) => i.kind === 'skill')!;

describe('חיפוש וסינון', () => {
  it('דורש שכל המילים יופיעו, בכל סדר', () => {
    expect(filterItems(seed, 'התיקון סיבה', 'all', '').map((i) => i.title)).toEqual(['מצא את הסיבה לפני התיקון']);
  });
  it('משלב סוג ונושא', () => {
    const found = filterItems(seed, '', 'skill', 'כתיבה');
    expect(found).toHaveLength(1);
    expect(found[0].slug).toBe('release-note');
  });
});

describe('אימות', () => {
  const ok = { kind: 'skill' as const, title: 'א', topic: 'ב', content: 'ג', slug: 'my-skill', description: 'ד' };
  it('מקבל סקיל תקין', () => expect(validate(ok)).toEqual({}));
  it.each(['My-Skill', 'a b', '-a', 'a--b', '../x', 'סקיל'])('דוחה שם תיקייה %s', (slug) => expect(validate({ ...ok, slug }).slug).toBeTruthy());
  it('לא דורש שדות סקיל בפרומפט', () => expect(validate({ ...ok, kind: 'prompt', slug: '', description: '' })).toEqual({}));
});

describe('קובץ סקיל וגיטהאב', () => {
  it('בונה כותרת תקינה גם עם מירכאות, נקודתיים ושורה חדשה', () => {
    const file = skillFile({ ...skill, description: 'כך: "מה חדש"\nועוד' });
    expect(file.startsWith('---\nname: release-note\ndescription: "כך: \\"מה חדש\\" ועוד"\n---\n\n')).toBe(true);
  });
  it('תיקייה נפרדת לכל סוכן', () => {
    expect(skillPath(skill, 'claude')).toBe('.claude/skills/release-note/SKILL.md');
    expect(skillPath(skill, 'codex')).toBe('.agents/skills/release-note/SKILL.md');
  });
  it('מפענח כתובות של פרויקט', () => {
    expect(parseRepo('https://github.com/dana/my.app.git')).toBe('dana/my.app');
    expect(parseRepo(' dana/app/ ')).toBe('dana/app');
    expect(parseRepo('dana')).toBeNull();
    expect(parseRepo('https://evil.com/dana/app')).toBeNull();
  });
  it('ממלא את הקובץ בקישור, ומוותר כשהוא ארוך', () => {
    const short = githubNewFile(skill, 'dana/app', 'claude');
    expect(short.prefilled).toBe(true);
    expect(new URL(short.url).searchParams.get('value')).toBe(skillFile(skill));
    const long = githubNewFile({ ...skill, content: 'א'.repeat(5000) }, 'dana/app', 'claude');
    expect(long.prefilled).toBe(false);
    expect(long.url).not.toContain('value=');
  });
});

describe('שמירה מקומית', () => {
  beforeEach(() => localStorage.clear());
  it('שומרת, מעדכנת ומוחקת', async () => {
    const store = createLocalStore();
    expect(await store.list()).toHaveLength(seed.length);
    await store.save({ ...skill, title: 'חדש' });
    expect((await store.list()).filter((i) => i.title === 'חדש')).toHaveLength(1);
    expect(await store.list()).toHaveLength(seed.length);
    for (const i of await store.list()) await store.remove(i.id);
    expect(await createLocalStore().list()).toEqual([]);
  });
});
