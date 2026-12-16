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

export function Account({mode}) {
  const navigate = useNavigate();
  const login = mode === 'login';
  const profile = mode === 'profile';
  const path = '/users/' + (profile ? session().userId : mode);
  const title = login ? 'Sign in' : profile ? 'Edit profile' : 'Register';
  async function save(form) {
    const data = Object.fromEntries(form);
    if (!data.about) delete data.about;
    if (login) {
      const {token} = await api(path, 'POST', {username:data.email, password:data.password});
      if (!token || !session(token)) throw new Error('Invalid session.');
      sessionStorage.setItem('token', token);
      navigate('/home', {replace:true});
    } else {
      await api(path, profile ? 'PUT' : 'POST', data);
      if (profile) sessionStorage.removeItem('token');
      navigate('/login');
    }
  }
  const fields = (user = {}) => <Submit save={save} label={title}>
    <h1>{title}</h1>
    {!login && <Field label="Name" name="name" maxLength={100} defaultValue={user.name}/>}
    <Field label="Email" name="email" type="email" maxLength={255} defaultValue={user.email}/>
    {!login && <Field label="About (optional)" name="about" multiline required={false} minLength={10} maxLength={255} defaultValue={user.about}/>}
    {!profile && <Field label="Password" name="password" type="password"/>}
    {mode === 'register' && <p>Use 8–20 characters with upper and lowercase letters, a digit and a symbol from @$!%*?&amp;.</p>}
    {profile && <p>Sign in again after saving.</p>}
  </Submit>;
  return <section className="account panel">
    <aside><Landscape/><h2>{profile ? 'Your author profile' : login ? 'Welcome back.' : 'Find your voice.'}</h2></aside>
    <div>{profile ? <Load path={path}>{fields}</Load> : fields()}
    {!profile && <Link to={login ? '/register' : '/login'}>{login ? 'New here? Create an account' : 'Already registered? Sign in'}</Link>}</div>
  </section>;
}

function Cover({post}) {
  return post.imageName && post.imageName !== 'default.png'
    ? <img alt="" src={base + '/posts/images/' + encodeURIComponent(post.imageName)}/> : null;
}

function Byline({post}) {
  return <div className="byline"><span>{post.user?.name?.[0] || 'A'}</span>{post.user?.name || 'Anonymous'}
    <small>· {Math.max(1, Math.ceil(post.content.trim().split(/\s+/).length / 220))} min read</small></div>;
}

export function Feed({search}) {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('keyword')?.trim();
  const category = params.get('topic');
  const page = Math.max(0, parseInt(params.get('page'),10) || 0);
  const write = session() ? '/create' : '/register';
  const path = search ? '/posts/search?' + new URLSearchParams({keyword,page,size:10})
    : (category ? '/category/' + encodeURIComponent(category) : '') + '/posts?pageNumber=' + page + '&pageSize=10&sortBy=postId&sortDir=desc';
  const go = next => setParams({...Object.fromEntries(params),page:next});
  if (search && !keyword) return <p>Enter a search term.</p>;
  return <>
    {search ? <><Link to="/home"><FiArrowLeft/> All articles</Link><h1>Results for “{keyword}”</h1></> : <>
      <section className="hero">
        <Landscape/>
        <div><h1>A place for<br/>curious <em>minds.</em></h1>
        <p>Read fresh perspectives and share your own.</p>
        <Link className="btn btn-primary" to={write}>Start writing <FiArrowRight/></Link></div>
      </section>
      <div className="topics"><h2>Latest articles</h2>
        <Load path="/categories/">{categories => categories.length > 0 && <div>
          <Link aria-current={!category ? 'page' : undefined} to="/home">All</Link>
          {categories.map(c => <Link key={c.categoryId} aria-current={String(c.categoryId) === category ? 'page' : undefined}
            to={'/home?topic='+c.categoryId}>{c.categoryTitle}</Link>)}
        </div>}</Load>
      </div>
    </>}
    <Load key={path} path={path}>{({content,totalPages}) => <>
      {!content.length && <section className="panel empty">
        {search ? <FiSearch/> : <FiBookOpen/>}
        <h3>{search ? 'No matching articles' : category ? 'No articles in this topic yet' : 'The first story starts here'}</h3>
        <p>{search ? 'Try a shorter phrase or a different keyword.' : 'Share something you learned, a question, or a new idea.'}</p>
        {search || category ? <Link to="/home">Browse all articles</Link> : <Link to={write}>Write the first article <FiArrowRight/></Link>}
      </section>}
      <div className="cards">{content.map(post => <Link key={post.postId} className="panel story" to={'/posts/' + post.postId}>
        <Cover post={post}/>
        <div><strong>{post.category?.categoryTitle}</strong>
        <h3>{post.postTitle}</h3>
        <p>{post.content.slice(0,240)}</p>
        <Byline post={post}/></div>
      </Link>)}</div>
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
  const {id} = useParams();
  const navigate = useNavigate();
  const path = '/posts/' + encodeURIComponent(id);
  const [revision, refresh] = useState(0);
  return <Load path={path}>{post => <article className="reader">
    <strong>{post.category?.categoryTitle}</strong>
    <h1>{post.postTitle}</h1>
    <Byline post={post}/>
    <Cover post={post}/>
    <Reading text={post.content}/>
    {canEdit(post) && <>
      <Link to={'/edit-post/' + id}>Edit article</Link>
      <Submit label="Delete article" save={async () => {
        if (window.confirm('Delete this article?')) {
          await api(path,'DELETE');
          navigate('/home');
        }
      }}/>
    </>}
    <h2>Comments</h2>
    <Load key={revision} path={path + '/comments'}>{comments => comments.map(c =>
      <p key={c.id}><strong>{c.username}</strong> {c.content}</p>)}</Load>
    {session() && <Submit key={'form'+revision} label="Comment" save={async form => {
      await api(path + '/comments','POST',{content:form.get('content')});
      refresh(n => n+1);
    }}><Field multiline label="Add a comment" name="content" maxLength={255}/></Submit>}
  </article>}</Load>;
}

export function Editor() {
  const {id} = useParams();
  const navigate = useNavigate();
  async function save(form) {
    if (id) {
      await updatePost(id,Object.fromEntries(form));
      navigate('/posts/' + id);
    } else {
      const category = form.get('category');
      form.delete('category');
      if (!form.get('image').size) form.delete('image');
      const post = await api('/user/' + session().userId + '/category/' + category + '/posts','POST',form);
      navigate('/posts/' + post.postId);
    }
  }
  const fields = (post, categories) => <section className="panel editor"><Submit label={id ? 'Save changes' : 'Publish'} save={save}>
    <h1>{id ? 'Edit article' : 'New article'}</h1>
    <Field label="Title" name="postTitle" maxLength={100} defaultValue={post.postTitle}/>
    <Composer initial={post.content}/>
    {!id && <>
      <label className="d-block mb-3">Category<select className="form-select" required name="category">
        <option value="">Choose a category</option>
        {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryTitle}</option>)}
      </select></label>
      <Field label="Cover image (optional)" type="file" name="image" required={false} accept="image/png,image/jpeg"/>
    </>}
  </Submit></section>;
  return id ? <Load path={'/posts/'+encodeURIComponent(id)}>{post => canEdit(post)
    ? fields(post) : <p role="alert">Access denied.</p>}</Load>
    : <Load path="/categories/">{categories => categories.length ? fields({},categories) :
      <section className="panel empty"><h2>No categories yet</h2>
        {session().admin ? <Link to="/dashboard">Create a category on the dashboard</Link>
          : <p>An administrator needs to add a category before you can publish.</p>}
      </section>}</Load>;
}
