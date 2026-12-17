import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Discover,{IndexArticle} from './Discover';
import {api,session} from '../services/api';
jest.mock('../services/api',()=>({api:jest.fn(),session:jest.fn()}));

const original=window.crypto;
const article={postId:7,slug:'ice',postTitle:'Glaciers',excerpt:'Ice fields'};
beforeEach(()=>{
  session.mockReturnValue({userId:1});
  let id=0;
  Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=>String(++id)}});
  api.mockImplementation(async path=>{
    if (path==='/ai/status') return {enabled:true,embeddings:true,remaining:3,provider:'local'};
    if (path.endsWith('/ask')) return {answer:'Cold [1]',sources:[article]};
    if (path.endsWith('/recommendations')) return [];
    return [article];
  });
});
afterEach(()=>{
  jest.resetAllMocks();
  jest.restoreAllMocks();
  Object.defineProperty(window,'crypto',{configurable:true,value:original});
});

test('semantic search and chat use separate consent and reuse the query key',async()=>{
  render(<MemoryRouter><Discover/></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(/learn/),{target:{value:'iceberg'}});
  fireEvent.click(await screen.findByLabelText(/semantic matches/));
  fireEvent.click(screen.getByText('Find articles'));
  expect(await screen.findByText('Answer with sources')).toBeDisabled();
  fireEvent.click(screen.getByLabelText(/up to four/));
  fireEvent.click(screen.getByText('Answer with sources'));
  expect(await screen.findByText('Cold [1]')).toBeInTheDocument();
  expect(screen.getByRole('link',{name:/Glaciers/})).toHaveAttribute('href','/read/ice');
  expect(api).toHaveBeenCalledWith('/discovery/search','POST',expect.objectContaining({requestId:'1',semantic:true}));
  expect(api).toHaveBeenCalledWith('/discovery/ask','POST',expect.objectContaining({requestId:'1',answerId:'2'}));
  fireEvent.change(screen.getByLabelText('Follow-up question'),{target:{value:'Why?'}});
  expect(screen.getByText('Ask follow-up')).toBeDisabled();
  fireEvent.click(screen.getByLabelText(/original question/));
  fireEvent.click(screen.getByText('Ask follow-up'));
  expect(await screen.findByText('Why?')).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith('/discovery/ask','POST',expect.objectContaining({requestId:'1',answerId:'3',followUps:['Why?']}));
  fireEvent.change(screen.getByLabelText(/learn/),{target:{value:'new'}});
  expect(screen.queryByText('Cold [1]')).toBeNull();
});

test('text search works without provider consent or AI availability',async()=>{
  api.mockImplementation(async path=>path==='/ai/status'?{enabled:false}:[article]);
  render(<MemoryRouter><Discover/></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(/learn/),{target:{value:'ice'}});
  fireEvent.click(screen.getByText('Find articles'));
  await screen.findByText('Matches');
  expect(screen.queryByText('Answer with sources')).toBeNull();
  expect(api).toHaveBeenCalledWith('/discovery/search','POST',{semantic:false,consent:false,query:'ice'});
});

test('authors can decline indexing',async()=>{
  const confirm=jest.spyOn(window,'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(<IndexArticle postId={7}/>);
  const button=await screen.findByText('Index for semantic search');
  fireEvent.click(button);
  expect(api).toHaveBeenCalledTimes(1);
  fireEvent.click(button);
  await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('Indexed'));
  expect(confirm).toHaveBeenCalledTimes(2);
});
