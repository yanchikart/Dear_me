import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import ts from 'typescript';

// Match the existing verification harness; every test gets fresh modules and storage.
function setup() {
  const values = new Map([['dear-me.session.v1', JSON.stringify({isLoggedIn: true, name: 'Test'})]]);
  const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)};
  const modules = new Map();
  function load(path) {
    if (modules.has(path)) return modules.get(path);
    const exports = {};
    const code = ts.transpileModule(readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(code, {exports, localStorage: storage, require: name => load(name === './profiles' ? 'src/lib/profiles.ts' : 'src/types.ts')});
    modules.set(path, exports);
    return exports;
  }
  return {...load('src/lib/storage.ts'), ...load('src/types.ts'), storage, values, key: 'dear-me.entries.v1.user.test'};
}
const plain = value => JSON.parse(JSON.stringify(value));
const make = (type = 'thoughts') => ({id: 'entry-1', type, createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-02T10:00:00Z', answers: ['Один', 'Два', 'Три'], freeText: 'Строка 1\nСтрока 2'});

for (const type of ['thoughts', 'memories', 'future-letter']) {
  test(`ENT-01/02 ${type}: content and presentation round trip`, () => {
    const s = setup();
    const entry = make(type);
    s.saveEntries([entry]);
    assert.deepEqual(plain(s.loadEntries()), [entry]);
    entry.sticker = 'flower';
    entry.presentation = {version: 1, background: 'pink', answers: [[{text: 'Один', bold: true, color: 'rose'}], [{text: 'Два'}], [{text: 'Три', color: 'sage'}]], freeText: [{text: entry.freeText, bold: true}]};
    s.saveEntries([entry]);
    assert.deepEqual(plain(s.loadEntries()), [entry]);
  });
  for (let field = 0; field < 4; field++) test(`ENT-03 ${type}: only field ${field} populated`, () => {
    const s = setup();
    const entry = {...make(type), answers: ['', '', ''], freeText: ''};
    if (field < 3) entry.answers[field] = 'Тест'; else entry.freeText = 'Тест';
    assert.equal(s.hasEntryContent(entry), true);
    s.saveEntries([entry]);
    assert.deepEqual(plain(s.loadEntries()), [entry]);
  });
}
for (const whitespace of ['', ' \t\n']) test(`ENT-04 empty content ${JSON.stringify(whitespace)}`, () => {
  assert.equal(setup().hasEntryContent({answers: [whitespace, whitespace, whitespace], freeText: whitespace}), false);
});
for (const patch of [{createdAt: 'bad'}, {updatedAt: 'bad'}, {type: 'unknown'}, {answers: ['one', 'two']}, {answers: ['one', 'two', 'three', 'four']}, {answers: ['one', 42, 'three']}]) {
  test(`ENT-05 rejects ${JSON.stringify(patch)} without overwriting`, () => {
    const s = setup();
    const raw = JSON.stringify({version: 1, entries: [{...make(), ...patch}]});
    s.values.set(s.key, raw);
    assert.throws(() => s.loadEntries());
    assert.equal(s.values.get(s.key), raw);
  });
}
test('ENT-06 rejects duplicate IDs without overwriting', () => {
  const s = setup();
  s.saveEntries([make(), make('memories')]);
  const before = s.values.get(s.key);
  assert.throws(() => s.loadEntries());
  assert.equal(s.values.get(s.key), before);
});
test('ENT-07 write failure propagates and preserves previous data', () => {
  const s = setup();
  s.saveEntries([make()]);
  const before = s.values.get(s.key);
  const failure = new Error('quota');
  s.storage.setItem = () => {throw failure;};
  assert.throws(() => s.saveEntries([]), error => error === failure);
  assert.equal(s.values.get(s.key), before);
});
test('ENT-08 empty storage and damaged JSON', () => {
  const s = setup();
  assert.deepEqual(plain(s.loadEntries()), []);
  s.values.set(s.key, '{broken');
  assert.throws(() => s.loadEntries());
  assert.equal(s.values.get(s.key), '{broken');
});
test('ENT-09 sorting leaves input unchanged', () => {
  const s = setup();
  const older = Object.freeze(make());
  const newer = Object.freeze({...make(), id: 'new', createdAt: '2026-12-01T00:00:00Z'});
  const entries = Object.freeze([older, newer]);
  assert.deepEqual(plain(s.sortEntries(entries)), [newer, older]);
  assert.deepEqual(entries, [older, newer]);
});
