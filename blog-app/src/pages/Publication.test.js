import {render, screen, fireEvent, waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {articleLink, Editor} from './Blog';

afterEach(() => {
  delete global.fetch;
  sessionStorage.clear();
});

test('article links use stable slugs with numeric fallback', () => {
  expect(articleLink({postId:3,slug:'example'})).toBe('/read/example');
  expect(articleLink({postId:3})).toBe('/posts/3');
});

test('new articles start private and never fall back to the legacy publish endpoint', async () => {
  sessionStorage.setItem('token','x.'+btoa(JSON.stringify({userId:8,exp:Date.now()/1000+1000}))+'.x');
  global.fetch = jest.fn().mockResolvedValueOnce({
    ok:true, headers:{get:()=>'application/json'},
    json:()=>[{categoryId:1,categoryTitle:'Books'}]
  }).mockResolvedValue({ok:false,status:404});
  render(<MemoryRouter><Editor/></MemoryRouter>);
  expect(await screen.findByLabelText('Publication')).toHaveValue('DRAFT');
  fireEvent.change(screen.getByLabelText('Title'),{target:{value:'New'}});
  fireEvent.change(screen.getByLabelText('Content'),{target:{value:'Notes'}});
  fireEvent.change(screen.getByLabelText('Category'),{target:{value:'1'}});
  fireEvent.submit(screen.getByText('Save article').closest('form'));
  await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  expect(global.fetch).toHaveBeenCalledTimes(2);
  const [url,{body}] = global.fetch.mock.calls[1];
  expect(url).toMatch(/publication\/user\/8\/category\/1\/posts$/);
  expect(body.get('status')).toBe('DRAFT');
  expect(body.get('visibility')).toBe('PRIVATE');
});
