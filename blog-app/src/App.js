import { FiMoon, FiSun, FiSearch, FiEdit3, FiFeather, FiLogOut } from 'react-icons/fi';
import { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { api, session, signOut } from './services/api';
import { Account, Feed, Article, Editor, Library } from './pages/Blog';
import Discover from './pages/Discover';
import ProtectedRoute from './components/ProtectedRoute';

const Dashboard = lazy(() => import('./components/Dashboard'));

export default function App() {
  const location = useLocation();
  const user = session();
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(signOut, user.expires - Date.now());
    return () => clearTimeout(timer);
  }, [user]);

  const [dark, setDark] = useState(() => localStorage.getItem('appearance') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.bsTheme = dark ? 'dark' : 'light';
    localStorage.setItem('appearance', dark ? 'dark' : 'light');
  }, [dark]);

  return <>
    <header><nav className="wrap">
      <Link className="brand" to="/home"><FiFeather/>BlogApp</Link>
      <form action="/search" className="search">
        <FiSearch/><input key={location.search} type="search" name="keyword" placeholder="Search articles"
          defaultValue={new URLSearchParams(location.search).get('keyword') || ''} aria-label="Search articles" required/>
      </form>
      <button className="icon" aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={() => setDark(!dark)}>
        {dark ? <FiSun/> : <FiMoon/>}
      </button>
      {user ? <>
        <div className="reader-links">
          {user.admin && <Link to="/dashboard">Dashboard</Link>}
          <Link to="/library">My articles</Link>
          <Link to="/saved">Saved</Link>
          <Link to="/profile">Profile</Link>
        </div>
        <Link className="btn btn-primary" to="/create"><FiEdit3/> Write</Link>
        <button className="icon" aria-label="Sign out" title="Sign out" onClick={async () => {
          try { await api('/users/logout','POST'); }
          catch { window.alert('Server logout failed. Only this tab will be signed out.'); }
          finally { signOut(); }
        }}><FiLogOut/></button>
      </> : <><Link to="/login">Sign in</Link><Link className="btn btn-primary" to="/register">Get started</Link></>}
    </nav></header>
    <main className="wrap">
    <Suspense fallback="Loading…">
      <Routes key={location.key}>
        <Route path="/" element={<Navigate replace to="/home"/>}/>
        <Route path="/discover" element={<ProtectedRoute><Discover key={user?.userId}/></ProtectedRoute>}/>
        <Route path="/home" element={<Feed/>}/>
        <Route path="/search" element={<Feed search/>}/>
        <Route path="/saved" element={<ProtectedRoute><Feed saved/></ProtectedRoute>}/>
        <Route path="/library" element={<ProtectedRoute><Library/></ProtectedRoute>}/>
        <Route path="/read/:slug" element={<Article/>}/>
        <Route path="/posts/:id" element={<Article/>}/>
        <Route path="/login" element={<Account mode="login"/>}/>
        <Route path="/register" element={<Account mode="register"/>}/>
        <Route path="/profile" element={<ProtectedRoute><Account mode="profile"/></ProtectedRoute>}/>
        <Route path="/create" element={<ProtectedRoute><Editor/></ProtectedRoute>}/>
        <Route path="/edit-post/:id" element={<ProtectedRoute><Editor/></ProtectedRoute>}/>
        <Route path="/dashboard" element={<ProtectedRoute admin><Dashboard/></ProtectedRoute>}/>
        <Route path="*" element={<p>Page unavailable.</p>}/>
      </Routes>
    </Suspense>
  </main>
  </>;
}
