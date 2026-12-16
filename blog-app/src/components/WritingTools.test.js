import {render,fireEvent,screen} from '@testing-library/react';
import {useState} from 'react';
import WritingTools from './WritingTools';
import {api} from '../services/api';
jest.mock('../services/api',()=>({api:jest.fn()}));
function Host() {
  const [body,setBody]=useState('Initial text');
  return <><output>{body}</output><WritingTools body={body} title="Post" setTitle={()=>{}} setBody={setBody}/></>;
}
afterEach(()=>jest.resetAllMocks());
test('disabled provider never sends text', async ()=>{
  api.mockResolvedValue({enabled:false});
  render(<Host/>);
  fireEvent.click(screen.getByText('Writing assistant'));
  expect(await screen.findByText(/AI is off/)).toBeInTheDocument();
  expect(api).toHaveBeenCalledTimes(1);
});
test('suggestions require consent and manual acceptance and support undo',async ()=>{
  const original=window.crypto;
  Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=> 'unique'}});
  try {
    api.mockImplementation(path=>Promise.resolve(path==='/ai/status' ?
      {enabled:true,remaining:3,history:[],provider:'test'} : {text:'Edited',remaining:2}));
    render(<Host/>);
    fireEvent.click(screen.getByText('Writing assistant'));
    expect(await screen.findByText('Generate suggestion')).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Generate suggestion'));
    await screen.findByText('Edited');
    expect(screen.getByRole('status')).toHaveTextContent('Initial text');
    fireEvent.click(screen.getByText('Use suggested text'));
    expect(screen.getByRole('status')).toHaveTextContent('Edited');
    fireEvent.click(screen.getByText('Undo suggestion'));
    expect(screen.getByRole('status')).toHaveTextContent('Initial text');
  } finally {Object.defineProperty(window,'crypto',{configurable:true,value:original});}
});
