import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import ts from 'typescript';
const modules = new Map();
let stored=null; let failWrite=false; const values=new Map([['dear-me.session.v1',JSON.stringify({version:1,name:'Яна',isLoggedIn:true})]]);
const localStorage={getItem:key=>key==='dear-me.entries.v1.user.%D1%8F%D0%BD%D0%B0' ? stored : values.get(key) ?? null,setItem:(key,value)=>{if(failWrite)throw Error('quota');if(key==='dear-me.entries.v1.user.%D1%8F%D0%BD%D0%B0') stored=value;else values.set(key,value);}};
function load(path){if(modules.has(path))return modules.get(path);const exports={};const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInNewContext(code,{exports,localStorage,require:name=>load(name === './profiles' ? 'src/lib/profiles.ts' : 'src/types.ts')});modules.set(path,exports);return exports;}
const s=load('src/lib/storage.ts');
assert.equal(s.loadEntries().length,0);
const make=(id,type,createdAt)=>({id,type,text:'Первая строка\nВторая строка',createdAt,updatedAt:createdAt});
const entries=[make('1','thoughts','2026-11-10T09:00:00Z'),make('2','memories','2026-11-11T09:00:00Z'),make('3','future-letter','2026-11-09T09:00:00Z')];
s.saveEntries(entries);assert.equal(s.loadEntries()[0].id,'2');assert.equal(s.loadEntries()[0].text,entries[0].text);assert.equal(s.loadEntries().length,3);
assert.equal(s.pastEntry(entries,new Date(2026,10,11,14)).id,'2');assert.equal(s.pastEntry([],new Date()),undefined);

const before=stored;failWrite=true;assert.throws(()=>s.saveEntries([]));assert.equal(stored,before);failWrite=false;
stored='{broken';assert.throws(()=>s.loadEntries());assert.equal(stored,'{broken');
stored=JSON.stringify({version:1,entries:[{...entries[0],type:'unknown'}]});assert.throws(()=>s.loadEntries());
console.log('PASS: empty storage, three types, persistence, new-first order, multiline text, past cutoff, empty Past, write failure, corrupt JSON, invalid type');

values.set('dear-me.session.v1',JSON.stringify({version:1,name:'Другой',isLoggedIn:true}));
assert.equal(s.loadEntries().length,0);
s.saveEntries([entries[2]]);
assert.equal(s.loadEntries()[0].id,'3');
values.set('dear-me.session.v1',JSON.stringify({version:1,name:'ЯНА',isLoggedIn:true}));
stored=before;
assert.equal(s.loadEntries().length,3);
const profiles=load('src/lib/profiles.ts');
values.set('dear-me.entries.v1',before);
values.set('dear-me.wishes.v1','[]');
profiles.migrateLegacy();
assert.equal(values.get('dear-me.legacy-owner.v1'),profiles.profileId('Яна'));
values.set('dear-me.session.v1',JSON.stringify({version:1,name:'Другой',isLoggedIn:true}));
profiles.migrateLegacy();
assert.equal(s.loadEntries().length,1);
const ownWishKey=profiles.userKey('dear-me.wishes.v1');
assert.equal(values.get(ownWishKey),undefined);
assert.equal(values.get('dear-me.entries.v1'),before);
console.log('PASS: profile isolation, returning profile, case normalization, migration owner, legacy backup, wishes keys');
