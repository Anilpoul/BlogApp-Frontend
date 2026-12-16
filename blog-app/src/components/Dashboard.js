import {useEffect, useRef, useState} from 'react';
import {BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip} from 'recharts';
import {FiDownload} from 'react-icons/fi';
import {api, getDashboardStats} from '../services/api';

function Chart({title, rows}) {
  return <section className="panel">
    <h2>{title}</h2>
    {!rows.length ? <p>No published articles yet.</p> :
      <ResponsiveContainer width="100%" height={Math.max(200,rows.length*42)}>
        <BarChart layout="vertical" data={rows.map(([name,count]) => ({name,Articles:Number(count)}))}>
          <XAxis type="number" allowDecimals={false}/>
          <YAxis type="category" dataKey="name" width={100} tick={{fill:'currentColor'}}/>
          <Tooltip contentStyle={{background:'var(--paper)'}}/>
          <Bar dataKey="Articles" fill="#26816f" radius={[0,6,6,0]}/>
        </BarChart>
      </ResponsiveContainer>}
  </section>;
}

export default function Dashboard() {
  const [stats,setStats] = useState();
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [categories,setCategories] = useState([]);
  const [selected,select] = useState(null);
  const report = useRef();
  function loadCategories() {
    api('/categories/').then(setCategories).catch(()=>setMessage('Could not load categories.'));
  }
  useEffect(loadCategories,[]);
  async function remove() {
    if (!window.confirm('Delete this empty category?')) return;
    setBusy(true);
    try {
      await api('/categories/'+selected.categoryId,'DELETE');
      select(null);
      loadCategories();
      setMessage('Category deleted.');
    } catch { setMessage('Could not delete. Only empty categories can be removed.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { getDashboardStats().then(setStats).catch(() => setStats(null)); },[]);
  async function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    try {
      await api('/categories/'+(selected?.categoryId || ''),selected ? 'PUT' : 'POST',Object.fromEntries(new FormData(form)));
      select(null);
      loadCategories();
      getDashboardStats().then(setStats).catch(()=>setMessage('Reload to refresh charts.'));
      form.reset();
      setMessage(selected ? 'Category updated.' : 'Category created.');
    } catch (e) { setMessage(e.message); }
    finally { setBusy(false); }
  }
  async function download() {
    try {
      const {default: pdf} = await import('html2pdf.js');
      await pdf().from(report.current).set({margin:8,filename:'dashboard_report.pdf'}).save();
    } catch { setMessage('Could not export report.'); }
  }
  if (stats === null) return <p role="alert">Dashboard unavailable.</p>;
  if (!stats) return <p>Loading dashboard…</p>;
  return <>
    <div ref={report}>
      <h1>Dashboard</h1>
      <div className="metrics">
        <section className="panel">Published articles<h2>{stats.totalPosts}</h2></section>
        <section className="panel">Active topics<h2>{stats.postsPerCategory.length}</h2></section>
        <section className="panel">Contributors<h2>{stats.postsByAuthor.length}</h2></section>
      </div>
      <div className="charts">
        <Chart title="Articles by topic" rows={stats.postsPerCategory}/>
        <Chart title="Articles by author" rows={stats.postsByAuthor}/>
      </div>
    </div>
    <button className="btn mb-4" onClick={download}><FiDownload/> Export PDF</button>
    <label className="d-block mb-3">Manage categories
      <select className="form-select" disabled={busy} value={selected?.categoryId || ''}
        onChange={e=>{select(categories.find(c=>String(c.categoryId)===e.target.value));setMessage('');}}>
        <option value="">New category</option>
        {categories.map(c=><option key={c.categoryId} value={c.categoryId}>{c.categoryTitle}</option>)}
      </select>
    </label>
    <form key={selected?.categoryId || 'new'} className="panel" onSubmit={add}>
      <h2>{selected ? 'Edit category' : 'New category'}</h2>
      <label className="d-block mb-3">Name<input className="form-control" name="categoryTitle" defaultValue={selected?.categoryTitle} required minLength={4} maxLength={100}/></label>
      <label className="d-block mb-3">Description<textarea className="form-control" name="categoryDescription" defaultValue={selected?.categoryDescription} required minLength={10} maxLength={255}/></label>
      <button className="btn btn-primary" disabled={busy}>{selected ? 'Save category' : 'Create category'}</button>
      {selected && <button type="button" className="btn" disabled={busy} onClick={remove}>Delete empty category</button>}
    </form>
    <p role="status">{message}</p>
  </>;
}
