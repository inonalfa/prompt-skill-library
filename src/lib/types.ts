export type Kind = 'prompt' | 'skill';

export interface Item {
  id: string;
  kind: Kind;
  title: string;
  topic: string;
  content: string;
  /** שם התיקייה של הסקיל, באנגלית. ריק בפרומפטים. */
  slug: string;
  /** מתי הסוכן צריך להשתמש בסקיל. ריק בפרומפטים. */
  description: string;
  createdAt: string;
}

export type Draft = Omit<Item, 'id' | 'createdAt'>;
