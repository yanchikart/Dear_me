import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {EntryEditor} from '../src/components/EntryEditor';
import App from '../src/App';

afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals();});
beforeEach(() => {localStorage.clear(); vi.stubGlobal('ResizeObserver', class {observe() {} unobserve() {} disconnect() {}}); vi.spyOn(window, 'scrollTo').mockImplementation(() => {});});
function open(onSave = vi.fn()) {
  render(<MemoryRouter initialEntries={['/new']}><Routes>
    <Route path="/new" element={<EntryEditor onSave={onSave}/>}/>
    <Route path="/archive" element={<h1>Тестовый архив</h1>}/>
  </Routes></MemoryRouter>);
  return onSave;
}
function write(index:number, text:string) {
  const field = screen.getAllByRole('textbox')[index];
  field.textContent = text; fireEvent.input(field);
}
const save = () => fireEvent.click(screen.getByRole('button', {name:'Сохранить'}));
test.each(['', ' \t\n'])('UI-01 empty content %j is rejected', text => {
  const onSave = open(); write(0,text); save();
  expect(screen.getByRole('alert').textContent).toContain('Ответь на любой вопрос');
  expect(onSave).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0]);
});
test.each(['Мысли','Воспоминания'])('UI-02 %s sends content and opens archive', label => {
  const onSave = open(); fireEvent.click(screen.getByRole('radio',{name:label}));
  ['Первый','Второй','Третий','Свободный текст'].forEach((text,index) => write(index,text));
  save();
  expect(onSave).toHaveBeenCalledWith(label === 'Мысли' ? 'thoughts' : 'memories', expect.objectContaining({answers:['Первый','Второй','Третий'],freeText:'Свободный текст'}));
  expect(screen.getByRole('heading',{name:'Тестовый архив'})).toBeTruthy();
});
test('UI-03 failed save preserves text, rich text, background and sticker', () => {
  const onSave = vi.fn(() => {throw new Error('quota');}); open(onSave);
  const field = screen.getAllByRole('textbox')[0];
  field.innerHTML = '<strong style="color: #8b2947">Важный текст</strong>'; fireEvent.input(field);
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'pink'}});
  fireEvent.click(screen.getByRole('button',{name:'Цветок'})); save();
  expect(screen.getByRole('alert').textContent).toContain('Не удалось сохранить');
  expect(field.textContent).toBe('Важный текст');
  expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('pink');
  expect(screen.getByRole('button',{name:'Цветок'}).getAttribute('aria-pressed')).toBe('true');
  expect(onSave.mock.calls[0]).toEqual(['thoughts',expect.objectContaining({sticker:'flower',presentation:expect.objectContaining({background:'pink',answers:expect.arrayContaining([[{text:'Важный текст',bold:true,color:'rose'}]])})})]);
  onSave.mockImplementation(() => {}); save();
  expect(onSave.mock.calls[1]).toEqual(onSave.mock.calls[0]);
});
test('UI-04 drafts remain separate when switching types', () => {
  open(); write(0,'Мысль'); write(3,'Свободная мысль');
  fireEvent.click(screen.getByRole('radio',{name:'Воспоминания'}));
  expect(screen.getAllByRole('textbox')[0].textContent).toBe(''); write(0,'Воспоминание');
  fireEvent.click(screen.getByRole('radio',{name:'Мысли'}));
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('Мысль');
  expect(screen.getAllByRole('textbox')[3].textContent).toBe('Свободная мысль');
  fireEvent.click(screen.getByRole('radio',{name:'Воспоминания'}));
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('Воспоминание');
  expect(screen.getAllByRole('textbox')[3].textContent).toBe('');
});
test('UI-05 future letter persists, appears in Future and opens for reading', () => {
  localStorage.setItem('dear-me.session.v1',JSON.stringify({version:1,isLoggedIn:true,name:'Test'}));
  render(<MemoryRouter initialEntries={['/new?type=future-letter']}><App/></MemoryRouter>);
  write(3,'Письмо тестовой себе'); save();
  expect(screen.getByRole('heading',{name:'Письма себе в будущее'})).toBeTruthy();
  fireEvent.click(screen.getByRole('link',{name:/Письмо тестовой себе/}));
  expect(screen.getByText('Письмо тестовой себе')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem('dear-me.entries.v1.user.test')!).entries[0]).toMatchObject({type:'future-letter',freeText:'Письмо тестовой себе'});
});
