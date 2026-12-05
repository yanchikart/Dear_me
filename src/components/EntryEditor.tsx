import { assetUrl } from '../lib/assets';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Feather } from 'lucide-react';
import { Button } from './ui/button';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { stickers, entryTypes, hasEntryContent, type EntryDraft, type EntryType, type Run, type Presentation } from '../types';

const colors = {default: '#30382f', rose: '#8b2947', sage: '#465a43'};
function readRuns(root: HTMLElement): Run[] {
  const result: Run[] = [];
  function walk(node: Node, style: Omit<Run,'text'> = {}) {
    if (node.nodeType === Node.TEXT_NODE) { if(node.textContent) result.push({text:node.textContent,...style}); return; }
    if (!(node instanceof HTMLElement)) return;
    if(node.tagName === 'BR') { result.push({text:'\n',...style}); return; }
    const next = {...style};
    if(['B','STRONG'].includes(node.tagName) || Number(node.style.fontWeight) >= 600) next.bold = true;
    const color = node.style.color || node.getAttribute('color');
    if(color) { const probe = document.createElement('span'); for(const [key,value] of Object.entries(colors)) { probe.style.color=value; if(probe.style.color === color || value === color.toLowerCase()) next.color=key as Run['color']; } }
    if(['DIV','P'].includes(node.tagName) && result.length && !result.at(-1)?.text.endsWith('\n')) result.push({text:'\n'});
    node.childNodes.forEach(child => walk(child,next));
  }
  root.childNodes.forEach(child => walk(child));
  return result.reduce<Run[]>((all,run) => { const last=all.at(-1); if(last && last.bold===run.bold && last.color===run.color) last.text+=run.text; else all.push({...run}); return all; },[]);
}
function Field({id,runs,onChange,onActive}: {id:string;runs:Run[];onChange:(runs:Run[])=>void;onActive:(node:HTMLDivElement)=>void}) {
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const node=ref.current!; node.replaceChildren(...runs.map(run => { const span=document.createElement('span'); span.textContent=run.text; span.style.color=colors[run.color ?? 'default']; span.style.fontWeight=run.bold ? '700':'400'; return span; })); },[]);
  return <div ref={ref} id={id} className="journal-input" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-labelledby={id+'-label'} data-placeholder="Напиши здесь…" onFocus={e=>onActive(e.currentTarget)} onInput={e=>onChange(readRuns(e.currentTarget))} onPaste={e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));}}/>;
}
const empty:EntryDraft={answers:['','',''],freeText:''};
function presentation(draft:EntryDraft):Presentation { return draft.presentation ?? {version:1,background:'default',answers:draft.answers.map(text=>[{text}]) as [Run[],Run[],Run[]],freeText:[{text:draft.freeText}]}; }
export function EntryEditor({onSave}:{onSave:(type:EntryType,draft:EntryDraft)=>void}) {
  const [params]=useSearchParams();
  const [type,setType]=useState<EntryType>(()=>params.get('type') === 'future-letter' ? 'future-letter' : 'thoughts');
  const [drafts,setDrafts]=useState<Partial<Record<EntryType,EntryDraft>>>({});
  const [error,setError]=useState('');
  const active=useRef<HTMLDivElement|null>(null);
  const selection=useRef<Range|null>(null);
  const navigate=useNavigate();
  const draft=drafts[type] ?? empty;
  const view=presentation(draft);
  function update(field:0|1|2|'freeText',runs:Run[]) {
    setDrafts(previous=>{const current=previous[type] ?? empty;const p=presentation(current);const next={...current,answers:[...current.answers] as EntryDraft['answers'],presentation:{...p,answers:[...p.answers] as Presentation['answers']}};const text=runs.map(run=>run.text).join('');if(field==='freeText'){next.freeText=text;next.presentation.freeText=runs;}else{next.answers[field]=text;next.presentation.answers[field]=runs;}return {...previous,[type]:next};});setError('');
  }
  function remember() { const s=window.getSelection();if(s?.rangeCount && active.current?.contains(s.anchorNode) && active.current.contains(s.focusNode)) selection.current=s.getRangeAt(0).cloneRange(); }
  function format(command:string,value?:string) { if(!active.current || !selection.current || !active.current.contains(selection.current.commonAncestorContainer)) return;active.current.focus();const s=window.getSelection();s?.removeAllRanges();s?.addRange(selection.current);document.execCommand(command,false,value);active.current.dispatchEvent(new Event('input',{bubbles:true}));remember(); }
  function submit(e:FormEvent) {e.preventDefault();if(!hasEntryContent(draft)){setError('Ответь на любой вопрос или напиши свободную запись.');document.getElementById('answer-0')?.focus();return;}try{onSave(type,draft);navigate(type === 'future-letter' ? '/future' : '/archive',{state:{saved:true}});}catch{setError('Не удалось сохранить запись. Текст и оформление остались в редакторе.');}}
  return <form className="diary-editor" onSubmit={submit} onKeyUp={remember} onMouseUp={remember} onTouchEnd={remember}>
    <header className="editor-heading"><Link className="logo" to="/">Dear Me</Link><h1>Новая запись</h1></header>
    <Link className="editor-back" to="/"><ArrowLeft size={20}/>На главную</Link>
    <RadioGroup value={type} onValueChange={value=>{setType(value as EntryType);active.current=null;selection.current=null;setError('');}} aria-label="Тип записи">{(Object.keys(entryTypes) as EntryType[]).map(key=><RadioGroupItem key={key} value={key}>{entryTypes[key].label}</RadioGroupItem>)}</RadioGroup>
    <div className="shared-toolbar" role="toolbar" aria-label="Оформление активного ответа">
      <button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>format('bold')} aria-label="Жирное выделение"><b>Ж</b></button>
      {(Object.keys(colors) as (keyof typeof colors)[]).map((color,i)=><button type="button" key={color} aria-label={['Основной цвет','Розовый цвет','Шалфейный цвет'][i]} title={['Основной','Розовый','Шалфейный'][i]} onMouseDown={e=>e.preventDefault()} onClick={()=>format('foreColor',colors[color])}><span className="color-dot" style={{background:colors[color]}}/></button>)}
      <button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>format('removeFormat')}>Сбросить</button>
      <label>Фон <select value={view.background} onChange={e=>{const background=e.target.value as Presentation['background'];setDrafts(previous=>({...previous,[type]:{...draft,presentation:{...view,background}}}));}}><option value="default">Молочный</option><option value="pink">Розовый</option><option value="pistachio">Фисташковый</option></select></label>
    </div>
    <fieldset className="sticker-picker"><legend>Стикер для записи</legend><button type="button" aria-pressed={!draft.sticker} onClick={()=>setDrafts(previous=>({...previous,[type]:{...draft,sticker:undefined}}))}>Без стикера</button>{(Object.keys(stickers) as (keyof typeof stickers)[]).map(key=><button type="button" key={key} aria-label={stickers[key].label} aria-pressed={draft.sticker === key} onClick={()=>setDrafts(previous=>({...previous,[type]:{...draft,sticker:key}}))}><img src={assetUrl(stickers[key].src)} alt=""/></button>)}</fieldset>
    <div className={'diary-sheet paper-'+view.background}>{draft.sticker && <img className="entry-sticker" src={assetUrl(stickers[draft.sticker].src)} alt={stickers[draft.sticker].label}/>}
      {([0,1,2] as const).map(index=><section className="diary-answer" key={index}><label id={`answer-${index}-label`} htmlFor={`answer-${index}`}><span className="question-number">{index+1}</span>{entryTypes[type].questions[index]}</label>{index === 0 && error && <p id="entry-error" className="error" role="alert">{error}</p>}<Field key={type+index} id={`answer-${index}`} runs={view.answers[index]} onActive={node=>{active.current=node;}} onChange={runs=>update(index,runs)}/></section>)}
      <section className="diary-answer"><label id="free-text-label" htmlFor="free-text"><span className="question-number"><Feather size={20}/></span>Свободная запись</label><Field key={type} id="free-text" runs={view.freeText} onActive={node=>{active.current=node;}} onChange={runs=>update('freeText',runs)}/></section>
    </div>
    <div className="editor-bottom-actions"><Button type="button" variant="secondary" onClick={()=>navigate('/')}>Отмена</Button><Button type="submit">Сохранить</Button></div>
  </form>;
}
