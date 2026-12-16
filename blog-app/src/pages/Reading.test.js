import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {Account,Article,Feed} from './Blog';

const response = data => ({ok:true,headers:{get:()=>'application/json'},json:()=>data});
const article = {postId:12,postTitle:'Rivers',content:'A story',user:{id:7,name:'Sam'}};

beforeEach(() => {
  global.fetch = jest.fn();
  sessionStorage.setItem('token','x.'+btoa(JSON.stringify({userId:8,exp:Date.now()/1000+900}))+'.x');
});

afterEach(() => {
  sessionStorage.clear();
  delete global.fetch;
});

test('registration sends all checked categories as numbers', async () => {
  sessionStorage.clear();
  global.fetch.mockResolvedValueOnce(response([{categoryId:2,categoryTitle:'Art'},{categoryId:5,categoryTitle:'Music'}]))
    .mockResolvedValueOnce(response({}));
  render(<MemoryRouter><Account mode="register"/></MemoryRouter>);
  fireEvent.click(await screen.findByLabelText('Art'));
  fireEvent.click(screen.getByLabelText('Music'));
  fireEvent.submit(screen.getByLabelText('Email').closest('form'));
  await waitFor(()=>expect(global.fetch).toHaveBeenCalledTimes(2));
  const data = JSON.parse(global.fetch.mock.calls[1][1].body);
  expect(data.categoryIds).toEqual([2,5]);
  expect(data.topicsLoaded).toBeUndefined();
});

test('reader can bookmark an article', async () => {
  global.fetch.mockImplementation(url => Promise.resolve(response(
    url.endsWith('/comments') ? [] : url.endsWith('/me/saved/12') ? false : article)));
  render(<MemoryRouter initialEntries={['/posts/12']}><Routes>
    <Route path="/posts/:id" element={<Article/>}/>
  </Routes></MemoryRouter>);
  fireEvent.click(await screen.findByText('Save for later'));
  expect(await screen.findByText('Remove from saved')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/me\/saved\/12$/),expect.objectContaining({method:'PUT'}));
});

test('removing the last saved article refreshes the list', async () => {
  global.fetch.mockResolvedValueOnce(response({content:[article],totalPages:1}))
    .mockResolvedValueOnce(response(null)).mockResolvedValueOnce(response({content:[],totalPages:0}));
  render(<MemoryRouter><Feed saved/></MemoryRouter>);
  fireEvent.click(await screen.findByText('Remove from saved'));
  expect(await screen.findByText('No saved articles here')).toBeInTheDocument();
  expect(global.fetch.mock.calls[1][1].method).toBe('DELETE');
});
