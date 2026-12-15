import { Navigate } from 'react-router-dom';
import { session } from '../services/api';

export default function ProtectedRoute({admin, children}) {
  const user = session();
  if (!user) return <Navigate replace to="/login"/>;
  return admin && !user.admin ? <p role="alert">Access denied.</p> : children;
}
