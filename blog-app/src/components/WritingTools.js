import {useEffect,useState,useRef} from 'react';
import {api} from '../services/api';

const tasks = {
  DRAFT:'Write a draft',OUTLINE:'Make an outline',GRAMMAR:'Correct spelling and grammar',
  REWRITE:'Improve clarity',TONE:'Change tone',TITLE:'Suggest a title',SUMMARY:'Summarize',
  INTRODUCTION:'Write an introduction',CONCLUSION:'Write a conclusion',TOPICS:'Suggest a category and tags'
};

export function useAiStatus() {
  const [status,setStatus] = useState(null);
  useEffect(()=>{
    let active = true;
    api('/ai/status').then(data=>{if (active) setStatus(data);})
      .catch(()=>{if (active) setStatus({error:true});});
    return ()=>{active=false;};
  },[]);
  return [status,setStatus];
}

export function Availability({status}) {
  if (!status) return <p>Checking availability...</p>;
  if (status.error) return <p role="alert">Assistant unavailable. You can keep writing.</p>;
  if (!status.enabled) return <p>AI is off on this server. Your text stays in the editor.</p>;
  return <p>{status.model} on {status.provider} ? {status.remaining} of {status.dailyLimit} requests left today (UTC)</p>;
}

export default function WritingTools({title,body,setTitle,setBody}) {
  const [open,setOpen] = useState(false);
  return <section className="my-3">
    <button type="button" className="btn" aria-expanded={open} onClick={()=>setOpen(!open)}>Writing assistant</button>
    {open && <Suggestions title={title} body={body} setTitle={setTitle} setBody={setBody}/>}
  </section>;
}

function Suggestions({title,body,setTitle,setBody}) {
  const [status,setStatus] = useAiStatus();
  const [task,setTask] = useState('GRAMMAR');
  const [brief,setBrief] = useState('');
  const [consent,setConsent] = useState(false);
  const [proposal,setProposal] = useState(null);
  const [undo,setUndo] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const retry = useRef(null);
  async function generate() {
    const signature = JSON.stringify([title,body,brief,task]);
    if (retry.current?.signature !== signature) retry.current={signature,id:crypto.randomUUID()};
    setBusy(true);
    setError('');
    try {
      const result = await api('/ai/writing','POST',{task,title,content:body,brief,consent,requestId:retry.current.id});
      retry.current = null;
      setProposal({title,body,task,text:result.text});
      setStatus({...status,remaining:result.remaining});
      api('/ai/status').then(setStatus).catch(()=>{});
    } catch (e) {
      setError(e.message);
      if (e.status) retry.current=null;
      api('/ai/status').then(setStatus).catch(()=>{});
    } finally {setBusy(false);}
  }
  const isTitle = proposal?.task === 'TITLE';
  const next = !proposal ? '' : proposal.task === 'INTRODUCTION' ? proposal.text+'\n\n'+body :
    proposal.task === 'CONCLUSION' ? body+'\n\n'+proposal.text : proposal.text;
  const changed = proposal && (body !== proposal.body || title !== proposal.title);
  function accept() {
    setUndo({title,body,afterTitle:isTitle ? next : title,afterBody:isTitle ? body : next});
    if (isTitle) setTitle(next); else setBody(next);
    setProposal(null);
  }
  return <div className="panel mt-3">
    <Availability status={status}/>
    {status?.enabled && <>
      <label className="d-block">Task<select className="form-select" value={task} disabled={busy || !!proposal}
        onChange={e=>setTask(e.target.value)}>{Object.entries(tasks).map(([id,name])=>
          <option key={id} value={id}>{name}</option>)}</select></label>
      <label className="d-block my-3">Brief or tone (optional)
        <textarea className="form-control" rows={2} maxLength={500} disabled={busy} value={brief} onChange={e=>setBrief(e.target.value)}/>
      </label>
      <label className="d-block mb-3"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Send my title, article and brief to {status.provider}. Suggestions are retained for up to 25 hours.</label>
      {!proposal && <button type="button" className="btn" onClick={generate}
        disabled={!consent || busy || !status.remaining || !(title+body+brief).trim()}>{busy ? 'Working...' : 'Generate suggestion'}</button>}
      {error && <p role="alert">{error}</p>}
      {proposal && <>
        <div className="row">
          {[isTitle ? title : body,next].map((value,i)=><div className="col-md-6" key={i}>
            <strong>{i ? 'Suggested' : 'Current'}</strong>
            <p style={{whiteSpace:'pre-wrap',maxHeight:320,overflow:'auto'}}>{value}</p>
          </div>)}
        </div>
        {changed && <p role="alert">Your text changed. Discard and generate again.</p>}
        {next.length>10000 && <p role="alert">Combined text exceeds the article limit.</p>}
        {proposal.task !== 'TOPICS' && <button type="button" className="btn btn-primary"
          disabled={changed || next.length>10000} onClick={accept}>{isTitle ? 'Use title' : 'Use suggested text'}</button>}
        <button type="button" className="btn" onClick={()=>setProposal(null)}>Discard</button>
      </>}
      {undo && title===undo.afterTitle && body===undo.afterBody && <button type="button" className="btn"
        onClick={()=>{setTitle(undo.title);setBody(undo.body);setUndo(null);}}>Undo suggestion</button>}
      <details className="mt-3"><summary>Recent requests</summary>
        {status.history.map(entry=><p key={entry.requestId}>{entry.operation} ? {entry.state} ? {entry.tokens} tokens
          {entry.estimatedUsd != null && ' ? estimated $'+entry.estimatedUsd} ? {new Date(entry.createdAt).toLocaleString()}</p>)}
      </details>
    </>}
  </div>;
}
