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
  return profile ? <Load path={path}>{fields}</Load> : fields();
}

export function Feed({search}) {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('keyword')?.trim();
  const page = Math.max(0, parseInt(params.get('page'),10) || 0);
  if (search && !keyword) return <p>Enter a search term.</p>;
  const path = search ? '/posts/search?' + new URLSearchParams({keyword,page,size:10})
    : '/posts?pageNumber=' + page + '&pageSize=10&sortBy=postId&sortDir=desc';
  const go = next => setParams({...Object.fromEntries(params),page:next});
  return <Load key={path} path={path}>{({content,totalPages}) => <>
    <h1>{search ? 'Results for “' + keyword + '”' : 'Latest articles'}</h1>
    {!content.length && <p>No articles found.</p>}
    {content.map(post => <article key={post.postId} className="py-3 border-bottom">
      <small>{post.category?.categoryTitle} · {post.user?.name}</small>
      <h2><Link to={'/posts/' + post.postId}>{post.postTitle}</Link></h2>
      <p>{post.content.slice(0,240)}</p>
    </article>)}
    <div className="d-flex justify-content-between mt-3">
      <button className="btn btn-light" disabled={!page} onClick={() => go(page-1)}>Previous</button>
      <button className="btn btn-light" disabled={page+1 >= totalPages} onClick={() => go(page+1)}>Next</button>
    </div>
  </>}</Load>;
}

export function canEdit(post, user = session()) {
  return !!user && (user.admin || user.userId === post.user?.id);
}

export function Article() {
  const {id} = useParams();
  const navigate = useNavigate();
  const path = '/posts/' + encodeURIComponent(id);
  const [revision, refresh] = useState(0);
  return <Load path={path}>{post => <>
    <h1>{post.postTitle}</h1>
    <p>{post.user?.name} · {post.category?.categoryTitle}</p>
    {post.imageName && post.imageName !== 'default.png' &&
      <img className="img-fluid mb-3" alt="" src={base + '/posts/images/' + encodeURIComponent(post.imageName)}/>}
    <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{post.content}</p>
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
  </>}</Load>;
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
  const fields = (post, categories) => <Submit label={id ? 'Save changes' : 'Publish'} save={save}>
    <h1>{id ? 'Edit article' : 'New article'}</h1>
    <Field label="Title" name="postTitle" maxLength={100} defaultValue={post.postTitle}/>
    <Field label="Content" multiline rows={12} name="content" maxLength={10000} defaultValue={post.content}/>
    {!id && <>
      <label className="d-block mb-3">Category<select className="form-select" required name="category">
        <option value="">Choose a category</option>
        {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.categoryTitle}</option>)}
      </select></label>
      <Field label="Cover image (optional)" type="file" name="image" required={false} accept="image/png,image/jpeg"/>
    </>}
  </Submit>;
  return id ? <Load path={'/posts/'+encodeURIComponent(id)}>{post => canEdit(post)
    ? fields(post) : <p role="alert">Access denied.</p>}</Load>
    : <Load path="/categories/">{categories => fields({},categories)}</Load>;
}
