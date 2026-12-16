import {render,fireEvent,screen,waitFor} from '@testing-library/react';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {Editor} from './Blog';

test('restore previews old text and saves with current version and UTC schedule', async ()=>{
  sessionStorage.setItem('token','x.'+btoa(JSON.stringify({userId:5,exp:Date.now()/1000+300}))+'.x');
  const ok = value => ({ok:true,headers:{get:()=>'application/json'},json:()=>value});
  global.fetch=jest.fn().mockResolvedValueOnce(ok({postId:7,rowVersion:3,user:{id:5},postTitle:'Now',content:'Current'}))
    .mockResolvedValueOnce(ok([{version:2,postTitle:'Earlier',content:'Before'}])).mockResolvedValueOnce({ok:false,status:409});
  const confirm=jest.spyOn(window,'confirm').mockReturnValue(true);
  try {
    render(<MemoryRouter initialEntries={['/edit-post/7']}><Routes>
      <Route path="/edit-post/:id" element={<Editor/>}/>
    </Routes></MemoryRouter>);
    fireEvent.click(await screen.findByText('Revision history'));
    fireEvent.click(await screen.findByText('Restore in editor'));
    expect(screen.getByLabelText('Content')).toHaveValue('Before');
    fireEvent.change(screen.getByLabelText('Publication'),{target:{value:'SCHEDULE'}});
    fireEvent.change(screen.getByLabelText(/Publish at/),{target:{value:'2099-01-01T09:00'}});
    fireEvent.click(screen.getByText('Save article'));
    await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Conflict'));
    expect(JSON.parse(global.fetch.mock.calls[2][1].body)).toMatchObject({
      postTitle:'Earlier',content:'Before',status:'DRAFT',visibility:'PUBLIC',rowVersion:3,
      publishAt:new Date('2099-01-01T09:00').toISOString()
    });
    expect(screen.getByLabelText('Content')).toHaveValue('Before');
  } finally {confirm.mockRestore();sessionStorage.clear();delete global.fetch;}
});
