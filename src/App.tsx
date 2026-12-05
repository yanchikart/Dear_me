import { assetUrl } from './lib/assets';
import { migrateLegacy } from './lib/profiles';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Feather, Leaf, Sparkles, Plane, House, Mountain } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { EntryEditor } from './components/EntryEditor';
import { stickers, entryExcerpt, entryTypes, type Entry, type EntryDraft, type EntryType } from './types';
import { loadEntries, saveEntries, sortEntries, pastEntry } from './lib/storage';
import { FuturePage, Mosaic, WishPage, WishProvider } from './components/Wishes';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'});

function EntryMeta({entry}: {entry: Entry}) {
  return (
    <div className="metadata">
      <span>{entryTypes[entry.type].label}</span>
      <time dateTime={entry.createdAt}>{dateFormat.format(new Date(entry.createdAt))}</time>
    </div>
  );
}

function Back({to = '/', children = 'На главную'}: {to?: string; children?: string}) {
  return <Link className="back" to={to}><ArrowLeft size={17}/>{children}</Link>;
}

function HomeEntry({entry, fromHome = true}: {entry: Entry; fromHome?: boolean}) {
  return (
    <Link className="entry-link card home-entry" to={`/entries/${entry.id}`} state={{fromHome}}>
      <EntryMeta entry={entry}/>
      <p className="excerpt">{entryExcerpt(entry)}</p>
      
    </Link>
  );
}

function Home({entries, name}: {entries: Entry[]; name: string}) {
  const previous = pastEntry(entries);
  const latest = entries.find(entry => entry.type === "thoughts");
  return (
    <>
      <div className="home-greeting"><div><div className="greeting-title"><h1>Привет, {name}!</h1><img src={assetUrl('/images/lily-head.png')} alt="" aria-hidden="true"/></div><p>Что хочется запомнить о сегодняшнем дне?</p></div><Button asChild><Link to="/new"><Feather size={20}/>Создать запись</Link></Button></div>
      <div className="journal-home">
      <section className="journal-section present"><Link className="section-hit" to={latest ? `/entries/${latest.id}` : "/new"} state={{fromHome: true}} aria-label="Открыть настоящее"/>
        <div className="present-intro">
          <div className="present-copy">
            <span className="eyebrow">{latest && new Date(latest.createdAt).toDateString() !== new Date().toDateString() ? "Сейчас" : "Сегодня"}</span>
            <h1>Настоящее</h1>
            
          </div>
          <div className="notebook" aria-hidden="true"><img className="notebook-cover" src={assetUrl('/images/notebook-closed.png')} alt=""/></div><div className="sprig" aria-hidden="true">
            <span className="sprig-stem"/><span className="sprig-leaf"/><span className="sprig-leaf small"/>
            <span className="sprig-flower">{Array.from({length: 5}, (_, index) => <i key={index}/>)}</span>
          </div>
        </div>
        {latest ? <><strong className="latest-label">Последняя запись</strong><HomeEntry entry={latest}/></> : <div className="home-empty"><p>С чего начнётся твоя история?<br/>Создай первую запись и сохрани этот день.</p></div>}
      </section>
      <section className="journal-section future"><Link className="section-hit" to="/future" aria-label="Открыть мои желания"/>
        <div className="section-heading">
          <div><span className="eyebrow">Будущее</span><h2>Мои желания</h2></div>
          
        </div>
        <p className="section-caption">Вдохновение для дней, которые ещё впереди.</p>
        <Mosaic preview/>
      </section>
      <section className="journal-section past"><Link className="section-hit" to="/archive" aria-label="Открыть архив"/><img className="envelope-image" src={assetUrl('/images/envelope.png')} alt="" aria-hidden="true"/>
        <div className="section-heading">
          <div><span className="eyebrow">Прошлое</span><h2>Из прошлого</h2></div>
          
        </div>
        {previous ? <HomeEntry entry={previous}/> : (
          <Card className="home-empty"><BookOpen size={28} aria-hidden="true"/><div><strong>Здесь пока нет записей</strong><p>Сохраняй свои мысли и воспоминания — они появятся здесь.</p></div></Card>
        )}
      </section>
    </div>
    </>
  );
}

function Archive({entries}: {entries: Entry[]}) {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const index = Math.max(0, entries.findIndex(entry => entry.id === params.get('entry')));
  const selected = entries[index];
  const layers = Math.min(2, entries.length - index - 1);

  function select(position: number) {
    setParams({entry: entries[position].id}, {replace: true, state: location.state, preventScrollReset: true});
  }

  return (
    <div className="reading archive">
      <Back/>
      <div className="page-heading"><h1>Мои записи</h1></div>
      {location.state?.saved && <p className="success" role="status">Запись сохранена в этом браузере.</p>}
      {selected ? (
        <>
          <div className="entry-stack">
            {layers > 1 && <div className="stack-layer stack-far" aria-hidden="true"/>}
            {layers > 0 && <div className="stack-layer stack-near" aria-hidden="true"/>}
            <Link className="entry-link card stack-front" to={`/entries/${selected.id}`}>
              <EntryMeta entry={selected}/>
              <p className="excerpt">{entryExcerpt(selected)}</p>
              <span className="card-arrow" aria-hidden="true"><ArrowRight size={20}/></span>
            </Link>
          </div>
          <div className="stack-controls">
            <Button variant="secondary" type="button" aria-label="Предыдущая, более новая запись" disabled={index === 0} onClick={() => select(index - 1)}><ArrowLeft size={19}/></Button>
            
            <Button variant="secondary" type="button" aria-label="Следующая, более старая запись" disabled={index === entries.length - 1} onClick={() => select(index + 1)}><ArrowRight size={19}/></Button>
          </div>
          <p className="stack-count" aria-live="polite">{index + 1} из {entries.length}</p>
        </>
      ) : (
        <Card className="empty">
          <BookOpen aria-hidden="true"/><h2>Пока нет записей</h2>
          <Button asChild><Link to="/new">Создать первую запись</Link></Button>
        </Card>
      )}
    </div>
  );
}

function StyledText({text, runs}: {text: string; runs?: import('./types').Run[]}) {
  if (!Array.isArray(runs) || !runs.every(run => run && typeof run.text === 'string') || runs.map(run => run.text).join('') !== text) return <>{text}</>;
  return <>{runs.map((run,index) => <span key={index} className={'ink-'+(['rose','sage'].includes(run.color ?? '') ? run.color : 'default')} style={{fontWeight:run.bold === true ? 700 : 400}}>{run.text}</span>)}</>;
}
function EntryView({entries}: {entries: Entry[]}) {
  const {id} = useParams();
  const location = useLocation();
  const entry = entries.find(item => item.id === id);
  const fromHome = location.state?.fromHome === true;
  const archiveUrl = entry?.type === 'future-letter' ? '/future' : entry ? `/archive?entry=${encodeURIComponent(entry.id)}` : '/archive';
  return (
    <div className="reading">
      <Back to={fromHome ? '/' : archiveUrl}>{fromHome ? 'На главную' : entry?.type === 'future-letter' ? 'В будущее' : 'В архив'}</Back>
      {entry ? (
        <Card className={`full-entry paper-${!('text' in entry) && ['pink','pistachio'].includes(entry.presentation?.background ?? '') ? entry.presentation?.background : 'default'}`}>
          <EntryMeta entry={entry}/>
          {!('text' in entry) && entry.sticker && Object.hasOwn(stickers, entry.sticker) && <img className="entry-sticker" src={assetUrl(stickers[entry.sticker].src)} alt={stickers[entry.sticker].label}/>}
          <h1 className="sr-only">{entryTypes[entry.type].label}</h1>
          {'text' in entry ? <p className="entry-text">{entry.text}</p> : (
            <div className="entry-answers">
              {entry.answers.map((answer, index) => answer.trim() !== '' && (
                <section key={index}><h2>{entryTypes[entry.type].questions[index]}</h2><p><StyledText text={answer} runs={entry.presentation?.answers?.[index]}/></p></section>
              ))}
              {entry.freeText.trim() !== '' && <section><h2>Свободная запись</h2><p><StyledText text={entry.freeText} runs={entry.presentation?.freeText}/></p></section>}
            </div>
          )}
        </Card>
      ) : <Card className="empty"><h1>Запись не найдена</h1><p>В этом браузере такой записи нет.</p></Card>}
    </div>
  );
}

function AppContent() {
  const [session, setSession] = useState(() => {
    try { migrateLegacy(); const value = JSON.parse(localStorage.getItem('dear-me.session.v1') || 'null'); return value?.version === 1 && typeof value.name === 'string' ? value : null; } catch { return null; }
  });
  useLayoutEffect(() => {
    const syncSession = (event: StorageEvent) => {
      if (event.key === 'dear-me.session.v1' || event.key === null) window.location.reload();
    };
    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);
  const [name, setName] = useState('');
  const [sessionError, setSessionError] = useState('');
  function authenticate(enter: boolean) {
    const next = {version: 1, name: enter ? name.trim() : session?.name, isLoggedIn: enter};
    if (enter && !next.name) { setSessionError('Введи своё имя.'); return; }
    try { migrateLegacy(next.name); localStorage.setItem('dear-me.session.v1', JSON.stringify(next)); window.location.assign(import.meta.env.BASE_URL); }
    catch { setSessionError('Не удалось сохранить вход. Проверь доступ к хранилищу браузера.'); }
  }
  const [initial] = useState(() => {
    try {
      return {entries: session?.isLoggedIn ? loadEntries() : [], error: ''};
    } catch {
      return {entries: [] as Entry[], error: 'Не удалось прочитать сохранённые записи. Сохранение недоступно до восстановления доступа к данным.'};
    }
  });
  const [entries, setEntries] = useState(initial.entries);
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus();
  }, [location.pathname]);

  function add(type: EntryType, draft: EntryDraft) {
    const timestamp = new Date().toISOString();
    const entry: Entry = {id: crypto.randomUUID(), type, ...draft, createdAt: timestamp, updatedAt: timestamp};
    const next = sortEntries([entry, ...loadEntries()]);
    saveEntries(next);
    setEntries(next);
  }

  if (!session?.isLoggedIn) return <div className="app-shell login-shell"><Link className="logo" to="/">Dear Me</Link><form className="login-form" onSubmit={event => {event.preventDefault(); authenticate(true);}}><span className="eyebrow">Личное пространство для себя</span><h1>Рада тебя видеть</h1><p>Как к тебе обращаться?</p><label htmlFor="profile-name">Твоё имя</label><input className="wish-input" id="profile-name" autoComplete="given-name" maxLength={80} value={name} onChange={event => setName(event.target.value)}/><Button type="submit">Войти</Button><p className="muted">У каждого имени отдельный дневник. Для возврата введи то же имя. Регистр букв не важен. Вход без пароля.</p>{sessionError && <p role="alert" className="error">{sessionError}</p>}</form></div>;
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">К содержимому</a>
      <header className="site-header"><Link className="logo" to="/">Dear Me <Sparkles size={24} aria-hidden="true"/></Link><nav aria-label="Основная навигация"><Link to="/archive">Архив</Link><Link to="/future">Мои желания</Link><button className="logout" onClick={() => authenticate(false)}>Выйти</button></nav></header>
      <main id="main" className={location.pathname === "/" ? "home-page" : "inner-page"} ref={main} tabIndex={-1}>
        {sessionError && <p role="alert" className="error">{sessionError}</p>}
        {initial.error && <p role="alert" className="error storage-error">{initial.error}</p>}
        <Routes>
          <Route path="/" element={<Home entries={entries} name={session.name}/>}/>
          <Route path="/new" element={<EntryEditor onSave={add}/>}/>
          <Route path="/archive" element={<Archive entries={entries.filter(entry => entry.type !== "future-letter")}/>}/>
          <Route path="/entries/:id" element={<EntryView entries={entries}/>}/>
          <Route path="/future" element={<><FuturePage/><section className="future-letters"><h2>Письма себе в будущее</h2>{entries.filter(entry => entry.type === "future-letter").map(entry => <HomeEntry key={entry.id} entry={entry} fromHome={false}/>)}{!entries.some(entry => entry.type === "future-letter") && <p>Здесь появятся твои письма себе.</p>}<Button asChild><Link to="/new?type=future-letter">Написать письмо</Link></Button></section></>}/>
          <Route path="/future/new" element={<WishPage key="new-wish" creating/>}/>
          <Route path="/future/:id" element={<WishPage/>}/>
          <Route path="*" element={<><Back/><h1>Страница не найдена</h1></>}/>
        </Routes>
      </main>
      <footer>Записи хранятся в этом браузере. Очистка данных браузера удалит их.</footer>
    </div>
  );
}

export default function App() { return <WishProvider><AppContent/></WishProvider>; }
