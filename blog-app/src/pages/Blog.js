import {IndexArticle} from './Discover';
import CoverStudio from '../components/CoverStudio';
import WritingTools from '../components/WritingTools';
import Landscape from '../components/Landscape';
import { FiArrowRight, FiBookOpen, FiArrowLeft, FiSearch } from 'react-icons/fi';
import Composer, { Reading } from '../components/Composer';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, base, session, updatePost } from '../services/api';

function Load({path, children}) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    api(path).then(data => active && setResult({data}))
      .catch(error => active && setResult({error}));
    return () => { active = false; };
  }, [path]);
  if (!result) return <p>Loading…</p>;
  return result.error ? <p role="alert">{result.error.message}</p> : children(result.data);
}

function Submit({save, children, label}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try { await save(new FormData(form)); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mb-4">
    {children}
    {error && <p role="alert" className="text-danger">{error}</p>}
    <button className="btn btn-primary" disabled={busy}>{busy ? 'Working…' : label}</button>
  </form>;
}

function Field({label, multiline, ...props}) {
  const Tag = multiline ? 'textarea' : 'input';
  return <label className="d-block mb-3">{label}<Tag className="form-control" required {...props}/></label>;
}

function Interests({selected = []}) {
  return <Load path="/categories/">{categories => categories.length ? <fieldset className="mb-4">
    <legend className="fs-5">Reading interests</legend>
    <p>Choose topics for your feed and search. Leave all unchecked to see every topic.</p>
    <input type="hidden" name="topicsLoaded" value="yes"/>
    <div className="d-flex flex-wrap gap-2">{categories.map(c =>
      <label key={c.categoryId} className="border rounded-pill px-3 py-2">
        <input type="checkbox" name="categoryIds" value={c.categoryId}
          defaultChecked={selected.includes(c.categoryId)}/> {c.categoryTitle}
      </label>)}</div>
  </fieldset> : <p>Topics will appear here when categories are available.</p>}</Load>;
}

function interests(form) {
  return form.has('topicsLoaded') ? {categoryIds:form.getAll('categoryIds').map(Number)} : {};
}

function Profile({initial, path}) {
  const [user, setUser] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save(form) {
    const name = form.get('name').trim();
    const about = form.get('about').trim();
    if (!name) throw new Error('Enter a display name.');
    if (about && about.length < 10) throw new Error('Use at least 10 characters for your bio.');
    const updated = await api(path, 'PUT', {name, about:about || null, ...interests(form)});
    setUser(updated);
    setEditing(false);
    setSaved(true);
  }

  return <section className="account panel">
    <aside><Landscape/><h2>My profile</h2></aside>
    <div>
      <h1>{editing ? 'Edit profile' : user.name}</h1>
      <strong>Login email</strong>
      <p className="mb-0">{user.email}</p>
      <small>This is your username and can’t be edited here.</small>
      {editing ? <Submit label="Save changes" save={save}>
        <div className="mt-4">
          <Field label="Display name" name="name" maxLength={100} defaultValue={user.name}/>
          <Field label="About (optional)" name="about" multiline rows={4} required={false}
            minLength={10} maxLength={255} defaultValue={user.about || ''}/>
        </div>
        <Interests selected={user.categoryIds}/>
        <button type="button" className="btn mb-2" onClick={() => setEditing(false)}>Cancel</button>
      </Submit> : <>
        <div className="mt-4"><strong>About</strong></div>
        <p style={{whiteSpace:'pre-wrap'}}>{user.about || 'Add a short bio to introduce yourself.'}</p>
        <p>Reading interests: {user.categoryIds?.length ? user.categoryIds.length + ' selected' : 'All topics'}</p>
        {saved && <p role="status">Profile saved.</p>}
        <button className="btn btn-primary mb-3" onClick={() => {
          setSaved(false);
          setEditing(true);
        }}>Edit profile</button>
        <Link to="/library">My articles <FiArrowRight/></Link>
      </>}
    </div>
  </section>;
}

export function Account({mode}) {
  const navigate = useNavigate();
  const login = mode === 'login';
  const path = '/users/' + (mode === 'profile' ? session().userId : mode);
  if (mode === 'profile') return <Load path={path}>{user => <Profile initial={user} path={path}/>}</Load>;
  const title = login ? 'Sign in' : 'Register';
  async function save(form) {
    const data = Object.fromEntries(form);
    if (!data.about) delete data.about;
    if (login) {
      const {token} = await api(path, 'POST', {username:data.email, password:data.password});
      if (!token || !session(token)) throw new Error('Invalid session.');
      sessionStorage.setItem('token', token);
      navigate('/home', {replace:true});
    } else {
      delete data.topicsLoaded;
      await api(path, 'POST', {...data, ...interests(form)});
      navigate('/login');
    }
  }
  const fields = <Submit save={save} label={title}>
    <h1>{title}</h1>
    {!login && <Field label="Name" name="name" maxLength={100}/>}
    <Field label="Email" name="email" type="email" maxLength={255}/>
    {!login && <Field label="About (optional)" name="about" multiline required={false} minLength={10} maxLength={255}/>}
    <Field label="Password" name="password" type="password"/>
    {!login && <Interests/>}
    {mode === 'register' && <p>Use 8–20 characters with upper and lowercase letters, a digit and a symbol from @$!%*?&amp;.</p>}
  </Submit>;
  return <section className="account panel">
    <aside><Landscape/><h2>{login ? 'Welcome back.' : 'Find your voice.'}</h2></aside>
    <div>{fields}
    <Link to={login ? '/register' : '/login'}>{login ? 'New here? Create an account' : 'Already registered? Sign in'}</Link></div>
  </section>;
}

export function articleLink(post) {
  return post.slug ? '/read/' + encodeURIComponent(post.slug) : '/posts/' + post.postId;
}

function stateLabel(post) {
  if (post.publishAt) return 'Scheduled';
  if (post.status === 'DRAFT') return 'Draft';
  return post.visibility === 'PRIVATE' ? 'Private' : 'Published';
}

export function Library() {
  const [filter,setFilter] = useState('All');
  return <>
    <h1>My articles</h1>
    <div className="tools mb-4 flex-wrap">
      {['All','Draft','Scheduled','Private','Published'].map(name => <button key={name} aria-pressed={filter === name}
        className={filter === name ? 'btn btn-primary' : 'btn'} onClick={() => setFilter(name)}>{name}</button>)}
    </div>
    <Load path={'/user/'+session().userId+'/posts'}>{posts => {
      const items = posts.filter(p => filter === 'All' || stateLabel(p) === filter).sort((a,b) => b.postId-a.postId);
      return items.length ? items.map(post => <section className="panel mb-3" key={post.postId}>
        <small>{stateLabel(post)} · {post.category?.categoryTitle}</small>
        <h3><Link to={articleLink(post)}>{post.postTitle}</Link></h3>
        <Link to={'/edit-post/'+post.postId}>Edit article</Link>
      </section>) : <p>No articles here yet. <Link to="/create">Start writing</Link></p>;
    }}</Load>
  </>;
}

function Cover({post}) {
  const [source,setSource] = useState();
  const name = post.imageName;
  const restricted = stateLabel(post) !== 'Published';
  useEffect(() => {
    if (!restricted || !name || name === 'default.png') return;
    let active = true;
    let url;
    api('/posts/images/'+encodeURIComponent(name)).then(blob => {
      if (active) {
        url = URL.createObjectURL(blob);
        setSource(url);
      }
    }).catch(() => { if (active) setSource(null); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name,restricted]);
  if (!name || name === 'default.png') return null;
  const src = restricted ? source : base + '/posts/images/' + encodeURIComponent(name);
  return src ? <img alt="" src={src}/> : null;
}

function Byline({post}) {
  return <div className="byline"><span>{post.user?.name?.[0] || 'A'}</span>{post.user?.name || 'Anonymous'}
    <small>· {Math.max(1, Math.ceil(post.content.trim().split(/\s+/).length / 220))} min read</small></div>;
}

function Topics({category}) {
  const reader = session();
  const links = (selected = []) => <Load path="/categories/">{categories => <div>
    <Link aria-current={!category ? 'page' : undefined} to="/home">{selected.length ? 'My feed' : 'All'}</Link>
    {categories.filter(c => !selected.length || selected.includes(c.categoryId)).map(c =>
      <Link key={c.categoryId} aria-current={String(c.categoryId) === category ? 'page' : undefined}
        to={'/home?topic='+c.categoryId}>{c.categoryTitle}</Link>)}
    {reader && <><Link to="/discover">Discover</Link><Link to="/profile">Edit interests</Link></>}
  </div>}</Load>;
  return reader ? <Load path={'/users/'+reader.userId}>{user => links(user.categoryIds)}</Load> : links();
}

function Bookmark({id, initial, onRemove}) {
  const [saved,setSaved] = useState(initial);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function toggle() {
    setBusy(true);
    setError('');
    try {
      await api('/me/saved/'+id, saved ? 'DELETE' : 'PUT');
      setSaved(!saved);
      if (saved) onRemove?.();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className="my-3">
    <button className="btn btn-primary" disabled={busy} aria-pressed={saved} onClick={toggle}>
      {saved ? 'Remove from saved' : 'Save for later'}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function Feed({search, saved}) {
  const [revision,refresh] = useState(0);
  const [params, setParams] = useSearchParams();
  const keyword = params.get('keyword')?.trim();
  const category = params.get('topic');
  const page = Math.max(0, parseInt(params.get('page'),10) || 0);
  const write = session() ? '/create' : '/register';
  const path = saved ? '/me/saved?page='+page : search ? '/posts/search?' + new URLSearchParams({keyword,page,size:10})
    : (category ? '/category/' + encodeURIComponent(category) : '') + '/posts?pageNumber=' + page + '&pageSize=10&sortBy=postId&sortDir=desc';
  const go = next => setParams({...Object.fromEntries(params),page:next});
  if (search && !keyword) return <p>Enter a search term.</p>;
  return <>
    {saved ? <><h1>Saved articles</h1><p>Only you can see this reading list.</p></> : search ? <><Link to="/home"><FiArrowLeft/> All articles</Link><h1>Results for “{keyword}”</h1></> : <>
      <section className="hero">
        <Landscape/>
        <div><h1>A place for<br/>curious <em>minds.</em></h1>
        <p>Read fresh perspectives and share your own.</p>
        <Link className="btn btn-primary" to={write}>Start writing <FiArrowRight/></Link></div>
      </section>
      <div className="topics"><h2>Latest articles</h2>
        <Topics category={category}/>
      </div>
    </>}
    {search && session() && <p><Link to={'/discover?q='+encodeURIComponent(keyword)}>Explore related articles and ask a question</Link></p>}
    <Load key={path+':'+revision} path={path}>{({content,totalPages}) => <>
      {saved && !content.length && <section className="panel empty">
        <h3>No saved articles here</h3><p>Open an article and choose Save for later.</p>
        <Link to="/home">Browse articles</Link>
      </section>}
      {!saved && !content.length && <section className="panel empty">
        {search ? <FiSearch/> : <FiBookOpen/>}
        <h3>{search ? 'No matching articles' : category ? 'No articles in this topic yet' : 'The first story starts here'}</h3>
        <p>{search ? 'Try a shorter phrase or a different keyword.' : 'Share something you learned, a question, or a new idea.'}</p>
        {search || category ? <Link to="/home">Browse all articles</Link> : <Link to={write}>Write the first article <FiArrowRight/></Link>}
      </section>}
      <div className="cards">{content.map(post => <div key={post.postId} className="panel story"><Link className="d-block text-reset text-decoration-none fw-normal" to={articleLink(post)}>
        <Cover post={post}/>
        <div className="p-4"><strong>{post.category?.categoryTitle}</strong>
        <h3>{post.postTitle}</h3>
        <p>{post.content.slice(0,240)}</p>
        <Byline post={post}/></div>
      </Link>
      {saved && <Bookmark id={post.postId} initial={true} onRemove={() => {
        if (page && content.length === 1) go(page-1);
        else refresh(n => n+1);
      }}/>}
      </div>)}</div>
      {(totalPages > 1 || page > 0) && <div className="pager">
        <button className="btn" disabled={!page} onClick={() => go(page-1)}>Previous</button>
        <span>Page {page+1}</span>
        <button className="btn" disabled={page+1 >= totalPages} onClick={() => go(page+1)}>Next</button>
      </div>}
    </>}</Load>
  </>;
}

export function canEdit(post, user = session()) {
  return !!user && (user.admin || user.userId === post.user?.id);
}

export function Article() {
  const {id,slug} = useParams();
  const path = slug ? '/posts/slug/'+encodeURIComponent(slug) : '/posts/'+encodeURIComponent(id);
  return <Load path={path}>{post => <Reader post={post}/>}</Load>;
}

function Reader({post}) {
  const id = post.postId;
  const navigate = useNavigate();
  const path = '/posts/'+id;
  const [revision, refresh] = useState(0);
  const [cover,setCover] = useState(post);
  const [studio,setStudio] = useState(false);
  return <article className="reader">
    {stateLabel(post) !== 'Published' && <p className="panel">{stateLabel(post)} · Only you and administrators can read this article.</p>}
    <strong>{post.category?.categoryTitle}</strong>
    <h1>{post.postTitle}</h1>
    <Byline post={post}/>
    <Cover post={cover}/>
    {session() && <Load path={'/me/saved/'+id}>{value => <Bookmark id={id} initial={value}/>}</Load>}
    <Reading text={post.content}/>
    {canEdit(post) && <>
      <Link to={'/edit-post/' + id}>Edit article</Link>
      {post.status==='PUBLISHED' && post.visibility==='PUBLIC' && <IndexArticle postId={id}/>}
      <details className="my-3"><summary>Change cover</summary>
        <Submit label="Replace cover" save={async form=>{
          setCover(await api('/posts/image/upload/'+id,'POST',form));
        }}>
          <Field label="New cover" type="file" name="image" accept="image/jpeg,image/png"/>
        </Submit>
        <button className="btn mb-3" onClick={()=>setStudio(!studio)} aria-expanded={studio}>AI cover studio</button>
        {studio && <CoverStudio id={id} onAttach={setCover}/>}
        {cover !== post && <p role="status">Cover updated.</p>}
      </details>
      <Submit label="Delete article" save={async () => {
        if (window.confirm('Delete this article?')) {
          await api(path,'DELETE');
          navigate('/home');
        }
      }}/>
    </>}
    {session() && post.status==='PUBLISHED' && post.visibility==='PUBLIC' &&
      <Load path={'/discovery/articles/'+id+'/related'}>{items=>items.length>0 && <section className="my-4">
        <h2>Related articles</h2>
        {items.map(item=><p key={item.postId}><Link to={articleLink(item)}>{item.postTitle}</Link></p>)}
      </section>}</Load>}
    <h2>Comments</h2>
    <Load key={revision} path={path + '/comments'}>{comments => comments.map(c =>
      <div key={c.id}><strong>{c.username}</strong> {c.content}
        {session() && (session().admin || session().userId === c.userId) &&
          <Submit label="Delete comment" save={async ()=>{
            if (!window.confirm('Delete this comment?')) return;
            await api('/comment/'+c.id,'DELETE');
            refresh(n=>n+1);
          }}/>}
      </div>)}</Load>
    {session() && <Submit key={'form'+revision} label="Comment" save={async form => {
      await api(path + '/comments','POST',{content:form.get('content')});
      refresh(n => n+1);
    }}><Field multiline label="Add a comment" name="content" maxLength={255}/></Submit>}
  </article>;
}

function RevisionPanel({post, restore}) {
  const [page,setPage] = useState(0);
  const [open,setOpen] = useState(false);
  return <section className="mb-3">
    <button type="button" className="btn" aria-expanded={open} onClick={()=>setOpen(!open)}>Revision history</button>
    {open && <Load key={page} path={'/publication/posts/'+post.postId+'/revisions?page='+page}>{items => <>
      {!items.length && <p>No earlier versions on this page.</p>}
      {items.map(item => <details key={item.version} className="my-3">
        <summary>{item.postTitle} ? {new Date(item.savedAt).toLocaleString()}</summary>
        <div className="row">
          {[item,post].map((version,i)=><div key={i} className="col-md-6">
            <strong>{i ? 'Current' : 'Previous'} ? {version.postTitle}</strong>
            <p style={{whiteSpace:'pre-wrap',maxHeight:300,overflow:'auto'}}>{version.content}</p>
          </div>)}
        </div>
        <button type="button" className="btn" onClick={()=>{
          if (window.confirm('Replace the text in your editor? Review it before saving.')) {
            restore(item);
            setOpen(false);
          }
        }}>Restore in editor</button>
      </details>)}
      {page > 0 && <button type="button" className="btn" onClick={()=>setPage(page-1)}>Newer</button>}
      {items.length === 10 && <button type="button" className="btn" onClick={()=>setPage(page+1)}>Older</button>}
    </>}</Load>}
  </section>;
}

function Publication({post}) {
  const [mode,setMode] = useState(post.publishAt ? 'SCHEDULE' :
    post.status === 'PUBLISHED' ? post.visibility : 'DRAFT');
  const [date,setDate] = useState(()=>{
    if (!post.publishAt) return '';
    const d = new Date(post.publishAt);
    return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  });
  return <>
    <label className="d-block mb-3">Publication
      <select className="form-select" name="mode" value={mode} onChange={e=>setMode(e.target.value)}>
        <option value="DRAFT">Save as draft</option>
        <option value="PRIVATE">Publish privately</option>
        <option value="PUBLIC">Publish publicly</option>
        <option value="SCHEDULE">Schedule public release</option>
      </select>
    </label>
    {mode === 'SCHEDULE' && <label className="d-block mb-3">Publish at
      <input className="form-control" type="datetime-local" name="publishAt" value={date}
        required onChange={e=>setDate(e.target.value)}/>
      <small>{Intl.DateTimeFormat().resolvedOptions().timeZone} {date && new Date(date).toUTCString()}</small>
      <p>The article stays hidden until release. Scheduling an existing post takes it offline now.</p>
    </label>}
  </>;
}

function ArticleForm({post,categories,save}) {
  const id = post.postId;
  const [title,setTitle] = useState(post.postTitle || '');
  const [body,setBody] = useState(post.content || '');
  return <section className="panel editor"><Submit label="Save article" save={form=>save(form,post)}>
    <h1>{id ? 'Edit article' : 'New article'}</h1>
    {id && <RevisionPanel post={post} restore={item=>{
      setTitle(item.postTitle);
      setBody(item.content || '');
    }}/>}
    <Field label="Title" name="postTitle" maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/>
    <Composer value={body} onChange={setBody}/>
    <WritingTools title={title} body={body} setTitle={setTitle} setBody={setBody}/>
    <Publication post={post}/>
    <p>Drafts and private articles are visible only to you and administrators. Public articles appear in feeds and search.</p>
    {!id && <>
      <label className="d-block mb-3">Category<select className="form-select" required name="category">
        <option value="">Choose a category</option>
        {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryTitle}</option>)}
      </select></label>
      <Field label="Cover image (optional)" type="file" name="image" required={false} accept="image/png,image/jpeg"/>
    </>}
  </Submit></section>;
}

export function Editor() {
  const {id} = useParams();
  const navigate = useNavigate();
  async function save(form,original) {
    const mode = form.get('mode');
    form.delete('mode');
    if (mode === 'SCHEDULE') {
      const due = new Date(form.get('publishAt'));
      if (!(due > new Date())) throw new Error('Choose a future publication time.');
      form.set('publishAt',due.toISOString());
    }
    form.set('status',mode === 'DRAFT' || mode === 'SCHEDULE' ? 'DRAFT' : 'PUBLISHED');
    form.set('visibility',mode === 'PUBLIC' || mode === 'SCHEDULE' ? 'PUBLIC' : 'PRIVATE');
    if (id) {
      const post = await updatePost(id,{...Object.fromEntries(form),rowVersion:original.rowVersion});
      navigate(articleLink(post));
    } else {
      const category = form.get('category');
      form.delete('category');
      if (!form.get('image').size) form.delete('image');
      const post = await api('/publication/user/' + session().userId + '/category/' + category + '/posts','POST',form);
      navigate(articleLink(post));
    }
  }
  return id ? <Load path={'/posts/'+encodeURIComponent(id)}>{post => canEdit(post)
    ? <ArticleForm post={post} save={save}/> : <p role="alert">Access denied.</p>}</Load>
    : <Load path="/categories/">{categories => categories.length ? <ArticleForm post={{}} categories={categories} save={save}/> :
      <section className="panel empty"><h2>No categories yet</h2>
        {session().admin ? <Link to="/dashboard">Create a category on the dashboard</Link>
          : <p>An administrator needs to add a category before you can publish.</p>}
      </section>}</Load>;
}
