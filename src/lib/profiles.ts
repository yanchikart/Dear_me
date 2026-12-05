export const SESSION_KEY = 'dear-me.session.v1';
export function profileId(name: string) { return encodeURIComponent(name.trim().toLocaleLowerCase('ru-RU')); }
export function userKey(base: string) {
  const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  if (!session?.isLoggedIn || typeof session.name !== 'string' || !session.name.trim()) throw new Error('No active profile');
  return `${base}.user.${profileId(session.name)}`;
}
// Bind legacy data before switching names. Originals remain as a recovery copy.
export function migrateLegacy(fallbackName?: string) {
  const marker = 'dear-me.legacy-owner.v1';
  let owner = localStorage.getItem(marker);
  if (!owner) {
    const old = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    const name = typeof old?.name === 'string' && old.name.trim() ? old.name : fallbackName;
    if (!name) return;
    owner = profileId(name);
    localStorage.setItem(marker, owner);
  }
  for (const base of ['dear-me.entries.v1', 'dear-me.wishes.v1']) {
    const target = `${base}.user.${owner}`;
    const raw = localStorage.getItem(base);
    if (raw !== null && localStorage.getItem(target) === null) localStorage.setItem(target, raw);
  }
}
