import {render,fireEvent,screen} from '@testing-library/react';
import {useState} from 'react';
import WritingTools from './WritingTools';
import CoverStudio from './CoverStudio';
import {api} from '../services/api';
jest.mock('../services/api',()=>({api:jest.fn()}));

const cryptoDescriptor=Object.getOwnPropertyDescriptor(window,'crypto');
const status={enabled:true,images:true,remaining:4,history:[],provider:'test'};
function Editor() {
  const [title,setTitle]=useState('Original');
  const [body,setBody]=useState('First sentence.');
  return <form><output>{title}</output><textarea name="content" value={body} readOnly/>
    <WritingTools title={title} setTitle={setTitle} body={body} setBody={setBody}/></form>;
}
beforeEach(()=>{
  Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=> 'unique'}});
  api.mockImplementation((path,method,data)=>Promise.resolve(path==='/ai/status' ? status :
    {text:data.task==='TITLES'?'One\nTwo\nThree\nFour\nFive':'Updated sentence.',remaining:3}));
});
afterEach(()=>{
  if (cryptoDescriptor) Object.defineProperty(window,'crypto',cryptoDescriptor);
  else delete window.crypto;
  jest.resetAllMocks();
});
async function choose(task) {
  render(<Editor/>);
  fireEvent.click(screen.getByText('Writing assistant'));
  fireEvent.change(await screen.findByLabelText(/Task/),{target:{value:task}});
  fireEvent.click(screen.getByRole('checkbox'));
}

test('only applies one of five titles on explicit acceptance',async()=>{
  await choose('TITLES');
  fireEvent.click(screen.getByText('Generate suggestion'));
  const button=await screen.findByText('Use: Three');
  expect(screen.getByRole('status')).toHaveTextContent('Original');
  fireEvent.click(button);
  expect(screen.getByRole('status')).toHaveTextContent('Three');
  fireEvent.click(screen.getByText('Undo suggestion'));
  expect(screen.getByRole('status')).toHaveTextContent('Original');
});

test('selected rewrite requires offsets and retains original on discard',async()=>{
  await choose('REWRITE');
  const input=screen.getByDisplayValue('First sentence.');
  fireEvent.click(screen.getByText('Generate suggestion'));
  expect(screen.getByRole('alert')).toHaveTextContent('Select a passage');
  input.setSelectionRange(0,5);
  fireEvent.click(screen.getByText('Generate suggestion'));
  fireEvent.click(await screen.findByText('Discard'));
  expect(input).toHaveValue('First sentence.');
  expect(api).toHaveBeenCalledWith('/ai/writing','POST',expect.objectContaining({selectionStart:0,selectionEnd:5}));
});

test('article-based covers require renewed consent',async()=>{
  let queued=false;
  const job={state:'QUEUED',id:'unique'};
  api.mockImplementation((path,method)=>{
    if (path==='/ai/status') return Promise.resolve({...status});
    if (method==='POST') {queued=true;return Promise.resolve(job);}
    return Promise.resolve(queued?[job]:[]);
  });
  render(<CoverStudio id={3} onAttach={jest.fn()}/>);
  fireEvent.click(await screen.findByLabelText(/only this description/));
  fireEvent.click(screen.getByLabelText(/for inspiration/));
  expect(screen.getByText('Generate preview')).toBeDisabled();
  fireEvent.click(screen.getByLabelText(/title and description/));
  fireEvent.click(screen.getByText('Generate preview'));
  expect(api).toHaveBeenCalledWith('/ai/covers/3','POST',expect.objectContaining({includeArticle:true,consent:true}));
  await screen.findByText('Cover job: queued');
});
