import { userKey } from '../lib/profiles';
import { createContext, useContext, useState, type ReactNode, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Leaf, Plus } from 'lucide-react';
import { wishes as examples } from '../data/demoWishes';
import { Button } from './ui/button';

interface Wish {
  id: string;
  title: string;
  image: string;
  shape: string;
  isFulfilled: boolean;
}
const storageKey = 'dear-me.wishes.v1';

function loadWishes(): Wish[] {
  const raw = localStorage.getItem(userKey(storageKey));
  if (raw === null) return examples.map(wish => ({...wish, isFulfilled: false}));
  const data = JSON.parse(raw);
  if (!Array.isArray(data) || !data.every(wish =>
    wish && typeof wish.id === 'string' && typeof wish.title === 'string' &&
    typeof wish.image === 'string' && typeof wish.isFulfilled === 'boolean' &&
    typeof wish.shape === 'string') || new Set(data.map(wish => wish.id)).size !== data.length) {
    throw new Error('Invalid wishes');
  }
  return data;
}

const WishContext = createContext<{
  wishes: Wish[];
  error: string;
  save: (wish: Wish) => void;
} | null>(null);

export function WishProvider({children}: {children: ReactNode}) {
  const [initial] = useState(() => {
    try { return {wishes: loadWishes(), error: ''}; }
    catch { return {wishes: [] as Wish[], error: 'Не удалось прочитать желания. Проверь доступ к данным браузера.'}; }
  });
  const [wishes, setWishes] = useState(initial.wishes);
  function save(wish: Wish) {
    const latest = loadWishes();
    const exists = latest.some(item => item.id === wish.id);
    const next = exists ? latest.map(item => item.id === wish.id ? wish : item) : [wish, ...latest];
    localStorage.setItem(userKey(storageKey), JSON.stringify(next));
    setWishes(next);
  }
  return <WishContext.Provider value={{wishes, error: initial.error, save}}>{children}</WishContext.Provider>;
}

function useWishes() {
  const value = useContext(WishContext);
  if (!value) throw new Error('WishProvider is required');
  return value;
}

function WishImage({wish}: {wish: Wish}) {
  const [failed, setFailed] = useState(false);
  return wish.image && !failed
    ? <img key={wish.image} src={wish.image} alt="" onError={() => setFailed(true)}/>
    : <div className="wish-placeholder"><Leaf size={32} aria-hidden="true"/></div>;
}

export function Mosaic({preview = false}: {preview?: boolean}) {
  const {wishes, error} = useWishes();
  if (error) return <p role="alert" className="error">{error}</p>;
  const visible = preview ? wishes.slice(0, 4) : wishes;
  return <div className={preview ? 'mosaic preview' : 'mosaic'}>
    {visible.map(wish => <Link key={wish.id} className={`wish-card ${wish.shape}`} to={`/future/${wish.id}`}>
      <WishImage wish={wish}/>
      {wish.isFulfilled && <span className="fulfilled"><Check size={14}/>Сбылось</span>}
      <p className="wish-copy">{wish.title}</p>
    </Link>)}
  </div>;
}

export function FuturePage() {
  const {error} = useWishes();
  return <div className="future-page">
    <Link className="back" to="/" aria-label="На главную"><ArrowLeft size={22}/></Link>
    <div className="page-heading"><h1>Мои желания</h1><p>Вдохновение для дней, которые ещё впереди.</p></div>
    {!error && <Button className="add-wish" asChild><Link to="/future/new"><Plus size={18}/>Добавить желание</Link></Button>}
    <Mosaic/>
  </div>;
}

async function photoData(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Выбери фотографию JPG, PNG или WebP.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Выбери фотографию размером до 12 МБ.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Не удалось обработать фотографию.');
    context.fillStyle = '#fffcf8';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .78);
  } finally { bitmap.close(); }
}

export function WishPage({creating = false}: {creating?: boolean}) {
  const {id} = useParams();
  const {wishes, error: loadError, save} = useWishes();
  const existing = wishes.find(wish => wish.id === id);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [image, setImage] = useState(existing?.image ?? '');
  const [fulfilled, setFulfilled] = useState(existing?.isFulfilled ?? false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();

  async function selectPhoto(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try { setImage(await photoData(file)); }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'Не удалось открыть фотографию.'); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) { setError('Напиши название желания.'); return; }
    try {
      const wish = {id: existing?.id ?? crypto.randomUUID(), title: title.trim(), image, shape: existing?.shape ?? 'portrait', isFulfilled: fulfilled};
      save(wish);
      setSaved(true);
      setError('');
      if (creating) navigate(`/future/${wish.id}`, {replace: true});
    } catch {
      setError('Не удалось сохранить желание. Возможно, в хранилище браузера закончилось место. Попробуй выбрать другое фото.');
    }
  }

  if (loadError || (!creating && !existing)) return <><Link to="/future">К желаниям</Link><p role="alert">{loadError || 'Желание не найдено.'}</p></>;
  return <div className="wish-detail">
    <Link className="back" to="/future" aria-label="К желаниям"><ArrowLeft size={22}/></Link>
    <div className="page-heading"><h1>{creating ? 'Новое желание' : existing?.title}</h1></div>
    <form onSubmit={submit}>
      {image && <img className="wish-photo" src={image} alt="Фото-ассоциация желания"/>}
      <label className="wish-label" htmlFor="wish-title">Название желания</label>
      <input className="wish-input" id="wish-title" value={title} onChange={event => {setTitle(event.target.value); setSaved(false);}}/>
      <label className="wish-label" htmlFor="wish-photo">Добавить или заменить фото</label>
      <input id="wish-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {void selectPhoto(event.target.files?.[0]); event.target.value = '';}}/>
      <label className="wish-status"><input type="checkbox" checked={fulfilled} onChange={event => {setFulfilled(event.target.checked); setSaved(false);}}/>Желание сбылось</label>
      {busy && <p role="status">Подготавливаю фото…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {saved && <p role="status" className="success">Желание сохранено.</p>}
      <Button type="submit" className="wish-save" disabled={busy}>Сохранить</Button>
    </form>
  </div>;
}
