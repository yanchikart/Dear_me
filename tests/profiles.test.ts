import {beforeEach, expect, test} from 'vitest';
import {migrateLegacy, profileId, SESSION_KEY, userKey} from '../src/lib/profiles';
import {loadEntries, saveEntries} from '../src/lib/storage';

const session = (name:string) => localStorage.setItem(SESSION_KEY,JSON.stringify({version:1,name,isLoggedIn:true}));
beforeEach(() => localStorage.clear());
test('PROF-01 entries and wishes are isolated and restored on returning', () => {
  session('Альфа');
  const entry = {id:'test',type:'thoughts' as const,text:'Тест',createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z'};
  saveEntries([entry]); localStorage.setItem(userKey('dear-me.wishes.v1'),'[{"id":"wish-a"}]');
  session('Бета'); expect(loadEntries()).toEqual([]); expect(localStorage.getItem(userKey('dear-me.wishes.v1'))).toBeNull();
  localStorage.setItem(userKey('dear-me.wishes.v1'),'[]');
  session('Альфа'); expect(loadEntries()).toEqual([entry]); expect(localStorage.getItem(userKey('dear-me.wishes.v1'))).toContain('wish-a');
});
test('PROF-02 case and surrounding whitespace normalize to same key', () => {
  expect(profileId('  ТеСт  ')).toBe(profileId('тест'));
  session(' ТеСт '); const key = userKey('entries'); session('тест'); expect(userKey('entries')).toBe(key);
});
test.each([null,{isLoggedIn:false,name:'Test'},{isLoggedIn:true,name:''},{isLoggedIn:true,name:' \t\n'}])('PROF-03 rejects inactive session %j', value => {
  if (value) localStorage.setItem(SESSION_KEY,JSON.stringify(value));
  expect(() => userKey('entries')).toThrow('No active profile');
});
test.each([false,true])('PROF-04 migration is idempotent; existing target=%s', populated => {
  session('Альфа');
  const bases = ['dear-me.entries.v1','dear-me.wishes.v1'];
  for (const base of bases) {localStorage.setItem(base,'legacy-'+base); if(populated) localStorage.setItem(userKey(base),'existing-'+base);}
  migrateLegacy(); migrateLegacy();
  for (const base of bases) expect(localStorage.getItem(userKey(base))).toBe((populated?'existing-':'legacy-')+base);
  const owner = localStorage.getItem('dear-me.legacy-owner.v1');
  session('Бета'); migrateLegacy();
  expect(localStorage.getItem('dear-me.legacy-owner.v1')).toBe(owner);
  for (const base of bases) {expect(localStorage.getItem(userKey(base))).toBeNull(); expect(localStorage.getItem(base)).toBe('legacy-'+base);}
});
