import { userKey } from './profiles';
import { entryTypes, hasEntryContent, type Entry } from '../types';

export const STORAGE_KEY = 'dear-me.entries.v1';

function isEntry(value: unknown): value is Entry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  if (
    typeof entry.id !== 'string' ||
    typeof entry.type !== 'string' ||
    !Object.hasOwn(entryTypes, entry.type) ||
    typeof entry.createdAt !== 'string' ||
    typeof entry.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(entry.createdAt)) ||
    !Number.isFinite(Date.parse(entry.updatedAt))
  ) return false;

  if ('text' in entry) return typeof entry.text === 'string' && entry.text.trim() !== '';
  const { answers, freeText } = entry;
  return Array.isArray(answers) && answers.length === 3 &&
    answers.every(answer => typeof answer === 'string') &&
    typeof freeText === 'string' &&
    hasEntryContent({answers: [answers[0], answers[1], answers[2]], freeText});
}

export function loadEntries(): Entry[] {
  const raw = localStorage.getItem(userKey(STORAGE_KEY));
  if (raw === null) return [];
  const data = JSON.parse(raw);
  if (
    data?.version !== 1 || !Array.isArray(data.entries) ||
    !data.entries.every(isEntry) ||
    new Set(data.entries.map((entry: Entry) => entry.id)).size !== data.entries.length
  ) throw new Error('Invalid entry storage');

  return sortEntries(data.entries);
}

export function sortEntries(entries: Entry[]) {
  return [...entries].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function saveEntries(entries: Entry[]) {
  localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify({version: 1, entries}));
}

export function pastEntry(entries: Entry[], now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sorted = sortEntries(entries);
  return sorted.find(entry => entry.type === 'memories')
    ?? sorted.find(entry => entry.type === 'thoughts' && Date.parse(entry.createdAt) < start);
}
