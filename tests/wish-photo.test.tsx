import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {WishPage, WishProvider} from '../src/components/Wishes';
import {photoData} from '../src/lib/photo';
vi.mock('../src/lib/photo', () => ({photoData: vi.fn()}));
const photo = vi.mocked(photoData);
const key = 'dear-me.wishes.v1.user.test';
const image = 'data:image/jpeg;base64,bmV3';
function open(path = '/future/new') {
  return render(<MemoryRouter initialEntries={[path]}><WishProvider><Routes>
    <Route path="/future/new" element={<WishPage creating/>}/>
    <Route path="/future/:id" element={<WishPage/>}/>
  </Routes></WishProvider></MemoryRouter>);
}
const upload = () => fireEvent.change(screen.getByLabelText('Добавить или заменить фото'), {target:{files:[new File(['x'],'photo.png',{type:'image/png'})]}});
const save = () => fireEvent.click(screen.getByRole('button',{name:'Сохранить'}));
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('dear-me.session.v1', JSON.stringify({isLoggedIn:true,name:'Test'}));
  localStorage.setItem(key,'[]');
  photo.mockReset().mockResolvedValue(image);
});
afterEach(() => {cleanup(); vi.restoreAllMocks();});
test.each(['image/jpeg','image/png','image/webp'])('IMG-01 preview and persistence for %s (mocked processing)', async type => {
  open();
  fireEvent.change(screen.getByLabelText('Название желания'),{target:{value:'Тестовое желание'}});
  fireEvent.change(screen.getByLabelText('Добавить или заменить фото'),{target:{files:[new File(['x'],'photo',{type})]}});
  expect((await screen.findByAltText('Фото-ассоциация желания')).getAttribute('src')).toBe(image);
  save();
  await waitFor(() => expect(JSON.parse(localStorage.getItem(key)!)[0]).toMatchObject({title:'Тестовое желание',image}));
});
test('IMG-04/07 error permits another selection and recovery', async () => {
  photo.mockRejectedValueOnce(new Error('Выбери фотографию JPG, PNG или WebP.'));
  open(); upload();
  expect((await screen.findByRole('alert')).textContent).toContain('JPG');
  expect((screen.getByLabelText('Добавить или заменить фото') as HTMLInputElement).disabled).toBe(false);
  upload();
  await screen.findByAltText('Фото-ассоциация желания');
  expect(screen.queryByRole('alert')).toBeNull();
});
test('IMG-07 damaged photo recovers', async () => {
  photo.mockRejectedValueOnce(new Error('Повреждённое фото'));
  open(); upload(); await screen.findByRole('alert'); upload();
  await screen.findByAltText('Фото-ассоциация желания');
  expect(screen.queryByRole('status')).toBeNull();
});
test('IMG-08 replacement retains ID after reopening', async () => {
  localStorage.setItem(key,JSON.stringify([{id:'existing',title:'Тест',image:'old',shape:'portrait',isFulfilled:false}]));
  const view = open('/future/existing'); upload();
  await waitFor(() => expect(screen.getByAltText('Фото-ассоциация желания').getAttribute('src')).toBe(image));
  save(); expect(JSON.parse(localStorage.getItem(key)!)).toHaveLength(1);
  view.unmount(); open('/future/existing');
  expect(screen.getByAltText('Фото-ассоциация желания').getAttribute('src')).toBe(image);
  expect(JSON.parse(localStorage.getItem(key)!)[0].id).toBe('existing');
});
test('IMG-09 failed save retains title and preview without success', async () => {
  open(); fireEvent.change(screen.getByLabelText('Название желания'),{target:{value:'Сохранить текст'}});
  upload(); await screen.findByAltText('Фото-ассоциация желания');
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(() => {throw new Error('quota');});
  save(); expect((await screen.findByRole('alert')).textContent).toContain('Не удалось сохранить');
  expect((screen.getByLabelText('Название желания') as HTMLInputElement).value).toBe('Сохранить текст');
  expect(screen.getByAltText('Фото-ассоциация желания').getAttribute('src')).toBe(image);
  expect(screen.queryByRole('status')).toBeNull(); expect(localStorage.getItem(key)).toBe('[]');
});
test('IMG-11 controls disabled until processing finishes', async () => {
  let resolve!: (value:string) => void;
  photo.mockReturnValueOnce(new Promise<string>(done => {resolve=done;}));
  open(); upload();
  expect(screen.getByRole('status').textContent).toContain('Подготавливаю');
  expect((screen.getByRole('button',{name:'Сохранить'}) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByLabelText('Добавить или заменить фото') as HTMLInputElement).disabled).toBe(true);
  resolve(image); await screen.findByAltText('Фото-ассоциация желания');
  expect((screen.getByRole('button',{name:'Сохранить'}) as HTMLButtonElement).disabled).toBe(false);
  expect((screen.getByLabelText('Добавить или заменить фото') as HTMLInputElement).disabled).toBe(false);
});
