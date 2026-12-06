/** A tiny in-browser notification inbox. Reminders (sports, release calendar)
 *  drop an entry here so nothing is missed if the toast was dismissed. */

export interface InboxItem {
  id: string;
  title: string;
  body?: string;
  href?: string;
  at: number;
  read: boolean;
}

const KEY = 'tigerstream:inbox';
export const INBOX_EVENT = 'tigerstream:inbox-changed';

export function readInbox(): InboxItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: InboxItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // storage unavailable
  }
  window.dispatchEvent(new Event(INBOX_EVENT));
}

export function addNotification(n: Omit<InboxItem, 'at' | 'read'>) {
  const items = readInbox();
  if (items.some((i) => i.id === n.id)) return;
  write([{ ...n, at: Date.now(), read: false }, ...items]);
}

export function markAllRead() {
  write(readInbox().map((i) => ({ ...i, read: true })));
}

export function clearInbox() {
  write([]);
}
