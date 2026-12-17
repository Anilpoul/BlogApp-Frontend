import {render,screen,fireEvent} from '@testing-library/react';
import CoverStudio from './CoverStudio';
import {api} from '../services/api';
jest.mock('../services/api',()=>({api:jest.fn()}));

test('resumes a ready preview without changing the cover until accepted',async()=>{
  const attach=jest.fn();
  URL.createObjectURL=jest.fn(()=>'blob:sample');
  URL.revokeObjectURL=jest.fn();
  api.mockResolvedValueOnce({enabled:true,images:true,remaining:1})
    .mockResolvedValueOnce([{id:'xyz',state:'READY',expiresAt:new Date(Date.now()+60000).toISOString()}])
    .mockResolvedValueOnce(new Blob()).mockResolvedValueOnce({postId:4})
    .mockResolvedValueOnce({images:true,enabled:true}).mockResolvedValueOnce([{state:'ATTACHED'}]);
  render(<CoverStudio id={4} onAttach={attach}/>);
  expect(await screen.findByAltText('Generated cover preview')).toBeInTheDocument();
  expect(attach).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Use this cover'));
  await screen.findByText('Cover job: attached');
  expect(attach).toHaveBeenCalledWith({postId:4});
  expect(api).toHaveBeenCalledWith('/ai/covers/4/xyz/attach','POST');
});
