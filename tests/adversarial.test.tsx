import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {Link,MemoryRouter,Route,Routes} from 'react-router-dom';
import {WishPage,WishProvider} from '../src/components/Wishes';
import App from '../src/App';

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('dear-me.session.v1',JSON.stringify({version:1,isLoggedIn:true,name:'Test'}));
  vi.spyOn(window,'scrollTo').mockImplementation(() => {});
});
afterEach(() => {cleanup();vi.restoreAllMocks();});
test('switching directly between wish routes must not overwrite the second wish with the first title', () => {
  const wishes = ['a','b'].map(id => ({id,title:`Wish ${id}`,image:'',shape:'portrait',isFulfilled:false}));
  localStorage.setItem('dear-me.wishes.v1.user.test',JSON.stringify(wishes));
  render(<MemoryRouter initialEntries={['/future/a']}><WishProvider><Link to="/future/b">Next wish</Link><Routes><Route path="/future/:id" element={<WishPage/>}/></Routes></WishProvider></MemoryRouter>);
  fireEvent.click(screen.getByRole('link',{name:'Next wish'}));
  expect((screen.getByLabelText('Название желания') as HTMLInputElement).value).toBe('Wish b');
  fireEvent.click(screen.getByRole('button',{name:'Сохранить'}));
  expect(JSON.parse(localStorage.getItem('dear-me.wishes.v1.user.test')!)).toEqual(wishes);
});
test('malformed optional presentation runs must not crash reading an otherwise valid entry', () => {
  localStorage.setItem('dear-me.entries.v1.user.test',JSON.stringify({version:1,entries:[{
    id:'bad-style',type:'thoughts',createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z',
    answers:['Сохранённый текст','',''],freeText:'',presentation:{version:1,answers:[[{text:'Сохранённый текст'},null]]}
  }]}));
  render(<MemoryRouter initialEntries={['/entries/bad-style']}><App/></MemoryRouter>);
  expect(screen.getByText('Сохранённый текст')).toBeTruthy();
});
