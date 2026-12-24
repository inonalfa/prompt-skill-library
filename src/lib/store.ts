import { seed } from './seed';
import type { Item } from './types';

/**
 * כל הגישה לנתונים עוברת כאן.
 * היום המידע נשמר בדפדפן אחד בלבד. כדי לעבור למסד נתונים,
 * כותבים מימוש נוסף של אותו ממשק ומחליפים את השורה האחרונה בקובץ.
 */
export interface ItemStore {
  list(): Promise<Item[]>;
  save(item: Item): Promise<void>;
  remove(id: string): Promise<void>;
}

const KEY = 'prompt-skill-library:v1';

export function createLocalStore(storage: Storage = localStorage): ItemStore {
  const read = (): Item[] => {
    const raw = storage.getItem(KEY);
    if (raw === null) return seed;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Stored library is not a list');
    return parsed as Item[];
  };
  const write = (items: Item[]) => storage.setItem(KEY, JSON.stringify(items));

  return {
    async list() {
      return [...read()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async save(item) {
      write([item, ...read().filter((other) => other.id !== item.id)]);
    },
    async remove(id) {
      write(read().filter((item) => item.id !== id));
    },
  };
}

export const store: ItemStore = createLocalStore();
