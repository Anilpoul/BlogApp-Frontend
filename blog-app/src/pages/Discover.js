import {useEffect,useState,useRef} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {FiCompass,FiSearch} from 'react-icons/fi';
import {api,session} from '../services/api';
import {Availability,useAiStatus} from '../components/WritingTools';

function Results({items,numbered=false}) {
  return items.map((item,index)=><article className="panel mb-3" key={item.postId}>
    <h3><Link to={'/read/'+encodeURIComponent(item.slug)}>
      {numbered && '['+(index+1)+'] '}{item.postTitle}
    </Link></h3>
    <p>{item.excerpt?.slice(0,360)}{item.excerpt?.length>360 && '...'}</p>
    {numbered && item.excerpt?.length>360 && <details>
      <summary>Full excerpt</summary><p>{item.excerpt}</p>
    </details>}
  </article>);
}

export function IndexArticle({postId}) {
  const [status,setStatus]=useAiStatus();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const key=useRef(null);
  if (!status?.embeddings) return null;
  async function index() {
    if (!window.confirm('Send this published title and article to '+status.provider+' to create search embeddings? This uses one request.')) return;
    setBusy(true);
    try {
      key.current ||= crypto.randomUUID();
      await api('/discovery/articles/'+postId+'/index','POST',{consent:true,requestId:key.current});
      setMessage('Indexed. Update the index again after editing this article.');
      key.current=null;
    } catch(e) {
      setMessage(e.message);
      if (e.status) key.current=null;
    } finally {
      setBusy(false);
      api('/ai/status').then(setStatus).catch(()=>{});
    }
  }
  return <section className="my-3">
    <button className="btn" type="button" onClick={index} disabled={busy || !status.remaining}>
      {busy ? 'Indexing...' : 'Index for semantic search'}
    </button>
    <p role="status">{message || status.remaining+' AI requests left today.'}</p>
  </section>;
}

export default function Discover() {
  const [params]=useSearchParams();
  const [query,setQuery]=useState(params.get('q') || '');
  const [semantic,setSemantic]=useState(false);
  const [status,setStatus]=useAiStatus();
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState(null);
  const [answer,setAnswer]=useState(null);
  const [follow,setFollow]=useState('');
  const [questions,setQuestions]=useState([]);
  const [recommendations,setRecommendations]=useState([]);
  const [error,setError]=useState('');
  const [consent,setConsent]=useState(false);
  const ids=useRef({});
  const user=session()?.userId;
  useEffect(()=>{
    let active=true;
    api('/discovery/recommendations').then(items=>{
      if (active && session()?.userId===user) setRecommendations(items);
    }).catch(()=>{if(active) setError('Recommendations unavailable. Try a search.');});
    return ()=>{active=false;};
  },[user]);
  function reset() {
    setError('');
    setMatches(null);
    setAnswer(null);
    setConsent(false);
    setFollow('');
    setQuestions([]);
    ids.current={};
  }
  async function run(ask) {
    setBusy(true);
    setError('');
    const followUps=ask && follow.trim() ? [...questions,follow.trim()].slice(-4) : [];
    setAnswer(null);
    try {
      if (semantic) ids.current.requestId ||= crypto.randomUUID();
      if (ask) ids.current.answerId ||= crypto.randomUUID();
      const result=await api('/discovery/'+(ask?'ask':'search'),'POST',{
        query:query.trim(),semantic,consent:ask?consent:semantic,...ids.current,
        ...(ask ? {followUps} : {})
      });
      if (session()?.userId!==user) return;
      setFollow('');
      setQuestions(followUps);
      setConsent(false);
      delete ids.current.answerId;
      if (ask) {
        setAnswer(result);
        setMatches(result.sources);
      } else setMatches(result);
    } catch(e) {
      setError(e.message);
      if (e.status) resetIds(ask);
      if (ask) setMatches(null);
    } finally {
      setBusy(false);
      if (semantic || ask) api('/ai/status').then(setStatus).catch(()=>{});
    }
  }
  function resetIds(ask) {
    if (ask) delete ids.current.answerId;
    else ids.current={};
  }
  return <>
    <Link to="/home">Back to my feed</Link>
    <h1 className="mt-3"><FiCompass/> Discover</h1>
    <p>Explore public articles in your selected topics. <Link to="/profile">Edit interests</Link></p>
    <form className="panel mb-4" onSubmit={e=>{e.preventDefault();run(false);}}>
      <label className="d-block">What would you like to learn?
        <input className="form-control my-2" required maxLength={400} value={query} disabled={busy}
          onChange={e=>{reset();setQuery(e.target.value);}}/>
      </label>
      {status?.enabled && <Availability status={status}/>}
      {status?.embeddings && <label className="d-block mb-3">
        <input type="checkbox" checked={semantic} disabled={busy}
          onChange={e=>{reset();setSemantic(e.target.checked);}}/> Include semantic matches from indexed articles.
        Send this query to {status.provider} for one AI request.
      </label>}
      <button className="btn btn-primary" disabled={busy || !query.trim() || (semantic && !status?.remaining)}>
        <FiSearch/> {busy ? 'Working...' : 'Find articles'}
      </button>
    </form>
    {error && <p role="alert">{error}</p>}
    {matches===null ? <>
      <h2>Recommended for you</h2>
      <p>Based on your interests and saved articles. Your own and already saved posts are excluded.</p>
      {!recommendations.length && <p>No recommendations yet.</p>}
      <Results items={recommendations}/>
    </> : <>
      {!!matches.length && status?.enabled && !answer && <section className="panel mb-3">
        <h2>Ask about these articles</h2>
        <label className="d-block mb-3"><input type="checkbox" checked={consent} disabled={busy}
          onChange={e=>setConsent(e.target.checked)}/> Send my question and up to four public excerpts to {status.provider} for one AI request.</label>
        <button className="btn" disabled={!consent || busy || !status.remaining} onClick={()=>run(true)}>Answer with sources</button>
      </section>}
      {answer && <section className="panel mb-3">
        <h2>Answer</h2>
        {questions.length>0 && <strong>{questions[questions.length-1]}</strong>}
        <p style={{whiteSpace:'pre-wrap'}}>{answer.answer}</p>
        {!!matches.length && <>
          <small>AI can make mistakes. Check the sources below.</small>
          <label className="d-block mt-3">Follow-up question
            <input className="form-control" value={follow} maxLength={400} disabled={busy}
              onChange={e=>{setFollow(e.target.value);delete ids.current.answerId;}}/>
          </label>
          <label className="d-block my-2"><input type="checkbox" checked={consent} disabled={busy}
            onChange={e=>setConsent(e.target.checked)}/> Send the original question, up to four follow-ups and current excerpts to {status?.provider} for one AI request.</label>
          <button type="button" className="btn" onClick={()=>run(true)}
            disabled={busy || !consent || !follow.trim() || !status?.remaining}>Ask follow-up</button>
        </>}
      </section>}
      {!!matches.length && <h2>{answer ? 'Sources' : 'Matches'}</h2>}
      {!matches.length && !answer && <p>No matching articles. Try another phrase.</p>}
      <Results items={matches} numbered={!!answer}/>
    </>}
  </>;
}
