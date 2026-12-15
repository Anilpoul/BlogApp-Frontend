import './App.css';
import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { api, session, signOut } from './services/api';
import { Account, Feed, Article, Editor } from './pages/Blog';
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

  return <div className="container py-4" style={{maxWidth:900}}>
    <nav className="d-flex gap-3 align-items-center flex-wrap border-bottom pb-3 mb-4">
      <Link className="fs-4 fw-bold text-dark text-decoration-none" to="/home">BlogApp</Link>
      <form action="/search" className="me-auto">
        <input className="form-control" name="keyword" placeholder="Search articles" aria-label="Search articles" required/>
      </form>
      {user ? <>
        <Link to="/create">Write</Link><Link to="/profile">Profile</Link>
        {user.admin && <Link to="/dashboard">Dashboard</Link>}
        <button className="btn btn-outline-secondary" onClick={async () => {
          try { await api('/users/logout','POST'); }
          catch { window.alert('Server logout failed. Only this tab will be signed out.'); }
          finally { signOut(); }
        }}>Sign out</button>
      </> : <><Link to="/login">Sign in</Link><Link to="/register">Register</Link></>}
    </nav>
    <Suspense fallback="Loading…">
      <Routes key={location.key}>
        <Route path="/" element={<Navigate replace to="/home"/>}/>
        <Route path="/home" element={<Feed/>}/>
        <Route path="/search" element={<Feed search/>}/>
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
  </div>;
}
