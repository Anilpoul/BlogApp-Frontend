import {render, screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import App from './App';
import {session, updatePost} from './services/api';
import {canEdit} from './pages/Blog';

function token(role, exp = Date.now()/1000 + 600) {
  return 'header.' + btoa(JSON.stringify({userId:7,role,exp})) + '.sig';
}

afterEach(() => sessionStorage.clear());

test('expired and malformed tokens', () => {
  expect(session(token('[ROLE_ADMIN]',1))).toBeNull();
  expect(session('broken')).toBeNull();
});

test('owner, non-owner and administrator editing', () => {
  const post = {user:{id:7}};
  expect(canEdit(post,null)).toBe(false);
  expect(canEdit(post,session(token('[ROLE_USER]')))).toBe(true);
  expect(canEdit(post,{userId:8,admin:false})).toBe(false);
  expect(canEdit(post,{...session(token('[ROLE_USER, ROLE_ADMIN]')),userId:8})).toBe(true);
});

test('dashboard ignores stale role storage', () => {
  sessionStorage.setItem('token',token('[ROLE_USER]'));
  sessionStorage.setItem('role','ROLE_ADMIN');
  render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
  expect(screen.getByRole('alert')).toHaveTextContent('Access denied');
});

test('anonymous editor redirects to login', () => {
  render(<MemoryRouter initialEntries={['/create']}><App/></MemoryRouter>);
  expect(screen.getByLabelText('Password')).toBeInTheDocument();
});

test('updates send only editable fields', async () => {
  const jwt = token('[ROLE_USER]');
  sessionStorage.setItem('token',jwt);
  global.fetch = jest.fn().mockResolvedValue({ok:true,headers:{get:()=>''},text:()=>''});
  await updatePost(4,{postTitle:'Title',content:'Text',imageName:'ignored'});
  expect(global.fetch.mock.calls[0][1]).toMatchObject({method:'PUT',headers:{Authorization:'Bearer '+jwt},
    body:JSON.stringify({postTitle:'Title',content:'Text'})});
  delete global.fetch;
});
