import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {FuturePage, WishPage, WishProvider} from '../src/components/Wishes';

const key = 'dear-me.wishes.v1.user.test';
const wish = {id:'existing',title:'Тестовое желание',image:'',shape:'portrait',isFulfilled:false};
function open(path = '/future/new') {
  return render(<MemoryRouter initialEntries={[path]}><WishProvider><Routes>
    <Route path="/future" element={<FuturePage/>}/>
    <Route path="/future/new" element={<WishPage creating/>}/>
    <Route path="/future/:id" element={<WishPage/>}/>
  </Routes></WishProvider></MemoryRouter>);
}
const save = () => fireEvent.click(screen.getByRole('button',{name:'Сохранить'}));
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('dear-me.session.v1',JSON.stringify({version:1,isLoggedIn:true,name:'Test'}));
  localStorage.setItem(key,'[]');
});
afterEach(() => {cleanup(); vi.restoreAllMocks();});

test('WISH-01 create without photo, reopen and read title', () => {
  const view = open();
  fireEvent.change(screen.getByLabelText('Название желания'),{target:{value:'  Увидеть море  '}});
  save();
  const stored = JSON.parse(localStorage.getItem(key)!);
  expect(stored).toHaveLength(1);
  expect(stored[0]).toMatchObject({title:'Увидеть море',image:'',isFulfilled:false});
  view.unmount(); open(`/future/${stored[0].id}`);
  expect(screen.getByRole('heading',{name:'Увидеть море'})).toBeTruthy();
  expect((screen.getByLabelText('Название желания') as HTMLInputElement).value).toBe('Увидеть море');
  expect(screen.queryByAltText('Фото-ассоциация желания')).toBeNull();
});
test('WISH-02 rename and fulfill, retaining ID and other wishes', () => {
  const other = {...wish,id:'other',title:'Другое желание'};
  localStorage.setItem(key,JSON.stringify([wish,other]));
  const view = open('/future/existing');
  fireEvent.change(screen.getByLabelText('Название желания'),{target:{value:'Новая мечта'}});
  fireEvent.click(screen.getByRole('checkbox',{name:'Желание сбылось'})); save();
  expect(screen.getByRole('status').textContent).toBe('Желание сохранено.');
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([{...wish,title:'Новая мечта',isFulfilled:true},other]);
  view.unmount(); const reopened = open('/future/existing');
  expect((screen.getByLabelText('Название желания') as HTMLInputElement).value).toBe('Новая мечта');
  expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
  reopened.unmount(); open('/future');
  expect(screen.getByRole('link',{name:/Сбылось.*Новая мечта/})).toBeTruthy();
});
test.each(['',' \t\n'])('WISH-03 rejects empty title %j without writing', title => {
  open();
  const write = vi.spyOn(Storage.prototype,'setItem');
  fireEvent.change(screen.getByLabelText('Название желания'),{target:{value:title}}); save();
  expect(screen.getByRole('alert').textContent).toBe('Напиши название желания.');
  expect(write).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBe('[]');
  expect(screen.queryByRole('status')).toBeNull();
});
for (const [label, raw] of [['broken JSON','{broken'],['duplicate IDs',JSON.stringify([wish,{...wish,title:'Дубликат'}])]]) {
  test.each(['/future','/future/new','/future/existing'])(`WISH-04 ${label} at %s preserves source`, path => {
    localStorage.setItem(key,raw);
    const write = vi.spyOn(Storage.prototype,'setItem'); open(path);
    expect(screen.getByRole('alert').textContent).toContain('Не удалось прочитать желания');
    expect(screen.queryByRole('button',{name:'Сохранить'})).toBeNull();
    expect(screen.queryByRole('link',{name:'Добавить желание'})).toBeNull();
    expect(write).not.toHaveBeenCalled();
    expect(localStorage.getItem(key)).toBe(raw);
  });
}
