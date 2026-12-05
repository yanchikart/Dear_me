import {readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// Run sequentially, restoring exact original bytes even when a test fails.
const cases = [
  ['midnight included', 'src/lib/storage.ts', 'Date.parse(entry.createdAt) < start', 'Date.parse(entry.createdAt) <= start', 'tests/past.test.ts'],
  ['oldest first', 'src/lib/storage.ts', 'Date.parse(b.createdAt) - Date.parse(a.createdAt)', 'Date.parse(a.createdAt) - Date.parse(b.createdAt)', 'tests/past.test.ts'],
  ['wish update creates duplicate', 'src/components/Wishes.tsx', 'const exists = latest.some(item => item.id === wish.id);', 'const exists = false;', 'tests/wishes.test.tsx'],
  ['duplicate IDs accepted', 'src/components/Wishes.tsx', 'new Set(data.map(wish => wish.id)).size !== data.length', 'false', 'tests/wishes.test.tsx'],
  ['12 MiB rejected', 'src/lib/photo.ts', 'file.size > 12 * 1024 * 1024', 'file.size >= 12 * 1024 * 1024', 'tests/photo.test.ts'],
  ['small photos enlarged', 'src/lib/photo.ts', 'Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height))', '1000 / Math.max(bitmap.width, bitmap.height)', 'tests/photo.test.ts'],
];
let survived = 0;
for (const [label,path,from,to,test] of cases) {
  const original = readFileSync(path);
  const source = original.toString('utf8');
  if (!source.includes(from)) throw new Error(`Mutation target missing: ${label}`);
  let result;
  try {
    writeFileSync(path,source.replace(from,to));
    result = spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run',test],{encoding:'utf8',timeout:45000});
  } finally {writeFileSync(path,original);}
  const output = (result.stdout ?? '') + (result.stderr ?? '');
  // An infrastructure error or timeout does not demonstrate test sensitivity.
  const caught = result.status !== 0 && /FAIL\s+tests\//.test(output);
  console.log(`${caught ? 'CAUGHT' : 'UNCONFIRMED'}: ${label}`);
  if (!caught) {survived++; console.log(output.slice(-2000));}
}
process.exitCode = survived ? 1 : 0;
