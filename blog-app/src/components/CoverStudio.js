import {useEffect,useState,useRef} from 'react';
import {api} from '../services/api';
import {useAiStatus,Availability} from './WritingTools';

export default function CoverStudio({id,onAttach}) {
  const [status,setStatus]=useAiStatus();
  const [job,setJob]=useState(null);
  const [busy,setBusy]=useState(false);
  const [brief,setBrief]=useState('');
  const [includeArticle,setIncludeArticle]=useState(false);
  const [consent,setConsent]=useState(false);
  const [error,setError]=useState('');
  const [preview,setPreview]=useState('');
  const retry=useRef();
  const path='/ai/covers/'+id;
  useEffect(()=>{
    if (!status?.images) return;
    let active=true, timer, url;
    async function check() {
      try {
        const [current]=await api(path);
        if (!active) return;
        setJob(current);
        if (current?.state==='READY') {
          const image=await api(path+'/'+current.id+'/preview');
          if (!active) return;
          url=URL.createObjectURL(image);
          setPreview(url);
          timer=setTimeout(()=>{setPreview('');setJob({...current,state:'EXPIRED'});},Math.max(0,Date.parse(current.expiresAt)-Date.now()));
        } else if (['QUEUED','WORKING'].includes(current?.state)) timer=setTimeout(check,4000);
      } catch(e) { if (active) setError(e.message); }
    }
    check();
    return ()=>{active=false;clearTimeout(timer);if (url) URL.revokeObjectURL(url);};
  },[path,status]);
  async function submit(attach) {
    setBusy(true);
    setError('');
    try {
      if (attach) onAttach(await api(path+'/'+job.id+'/attach','POST'));
      else {
        if (retry.current?.brief!==brief || retry.current?.includeArticle!==includeArticle)
          retry.current={brief,includeArticle,id:crypto.randomUUID()};
        setJob(await api(path,'POST',{requestId:retry.current.id,brief,consent,includeArticle}));
        retry.current=null;
      }
      setPreview('');
      setStatus(await api('/ai/status'));
    } catch(e) {
      if (e.status) retry.current=null;
      setError(e.message);
    } finally {setBusy(false);}
  }
  const waiting=['QUEUED','WORKING'].includes(job?.state);
  return <section className="panel mb-3">
    <h3>Generate a cover</h3>
    <Availability status={status}/>
    {status?.enabled && !status.images && <p>Image generation is off.</p>}
    {status?.images && <>
      {job && <p role="status">Cover job: {job.state.toLowerCase()}</p>}
      {preview && <><img src={preview} alt="Generated cover preview"/>
        <p>Available until {new Date(job.expiresAt).toLocaleString()}.</p>
        <button className="btn btn-primary" disabled={busy} onClick={()=>submit(true)}>Use this cover</button>
      </>}
      {!waiting && <>
        <label className="d-block mt-3">Describe the image
          <textarea className="form-control" value={brief} maxLength={800} onChange={e=>setBrief(e.target.value)}/>
        </label>
        <label className="d-block my-2"><input type="checkbox" checked={includeArticle}
          onChange={e=>{setIncludeArticle(e.target.checked);setConsent(false);}}/> Use my saved article for inspiration</label>
        <label className="d-block my-2"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Send {includeArticle ? 'my saved article, title and description' : 'only this description'} to {status.provider} for image generation.</label>
        <button className="btn" disabled={busy || (!brief.trim() && !includeArticle) || !consent || !status.remaining}
          onClick={()=>submit(false)}>{preview ? 'Generate another preview' : 'Generate preview'}</button>
      </>}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
