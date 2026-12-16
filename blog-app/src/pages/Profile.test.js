import {render, screen, fireEvent} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {Account} from './Blog';

const user = {name:'Alice',email:'alice@example.org',about:'I write about Java.'};
const response = data => ({ok:true, headers:{get:()=>'application/json'}, json:()=>data});

beforeEach(async () => {
  sessionStorage.setItem('token','x.'+btoa(JSON.stringify({userId:8,exp:Date.now()/1000+900}))+'.x');
  global.fetch = jest.fn().mockResolvedValueOnce(response(user)).mockResolvedValueOnce(response([{categoryId:2,categoryTitle:"Java"}]));
  render(<MemoryRouter><Account mode="profile"/></MemoryRouter>);
  await screen.findByText(user.email);
});

afterEach(() => {
  delete global.fetch;
  sessionStorage.clear();
});

test('opens the profile in view mode and discards cancelled edits', async () => {
  expect(await screen.findByText(user.email)).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).toBeNull();
  fireEvent.click(screen.getByText('Edit profile'));
  expect(screen.getByText(user.email)).toBeInTheDocument();
  expect(screen.getAllByRole('textbox')).toHaveLength(2);
  fireEvent.change(screen.getByLabelText('Display name'),{target:{value:'Discard'}});
  fireEvent.click(screen.getByText('Cancel'));
  expect(screen.getByText('Alice')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test('saves name, bio and interests and stays signed in', async () => {
  global.fetch.mockResolvedValueOnce(response({...user,name:'Jane',about:null}));
  fireEvent.click(await screen.findByText('Edit profile'));
  fireEvent.click(await screen.findByLabelText('Java'));
  fireEvent.change(screen.getByLabelText('Display name'),{target:{value:'Jane'}});
  fireEvent.change(screen.getByLabelText('About (optional)'),{target:{value:''}});
  fireEvent.click(screen.getByText('Save changes'));
  expect(await screen.findByText('Profile saved.')).toBeInTheDocument();
  expect(screen.getByText('Jane')).toBeInTheDocument();
  const [url, options] = global.fetch.mock.calls[2];
  expect(url).toMatch(/users\/8$/);
  expect(options.method).toBe('PUT');
  expect(JSON.parse(options.body)).toEqual({name:'Jane',about:null,categoryIds:[2]});
  expect(sessionStorage.getItem('token')).toBeTruthy();
});
