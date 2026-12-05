import {afterEach, expect, test, vi} from 'vitest';
import {pastEntry} from '../src/lib/storage';
import type {Entry, EntryType} from '../src/types';

const make = (id:string,type:EntryType,date:Date):Entry => ({id,type,text:'Тестовая запись',createdAt:date.toISOString(),updatedAt:date.toISOString()});
// Construct local dates to verify the local-day contract in any host timezone.
const now = new Date(2026,10,15,14,30);
afterEach(() => vi.useRealTimers());
test('PAST-01 newest memory takes priority over newer thoughts', () => {
  const older = make('old-memory','memories',new Date(2026,10,10));
  const newest = make('new-memory','memories',new Date(2026,10,12));
  const thoughts = make('thought','thoughts',new Date(2026,10,14));
  expect(pastEntry([older,thoughts,newest],now)).toBe(newest);
});
test('PAST-01 without memories chooses newest thought before today', () => {
  const older = make('old','thoughts',new Date(2026,10,10));
  const latest = make('latest','thoughts',new Date(2026,10,14,23));
  expect(pastEntry([older,make('today','thoughts',now),latest,make('letter','future-letter',now)],now)).toBe(latest);
});
test('PAST-02 excludes midnight today, includes one millisecond before it', () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const midnight = new Date(2026,10,15);
  const today = make('midnight','thoughts',midnight);
  const yesterday = make('yesterday','thoughts',new Date(midnight.getTime()-1));
  expect(pastEntry([today,yesterday])).toBe(yesterday);
  expect(pastEntry([today])).toBeUndefined();
});
test('PAST-02 letters only and empty list have no past entry', () => {
  expect(pastEntry([make('letter','future-letter',new Date(2026,10,1))],now)).toBeUndefined();
  expect(pastEntry([],now)).toBeUndefined();
});
