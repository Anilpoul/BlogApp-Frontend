import { jwtDecode } from 'jwt-decode';

export const base = (process.env.REACT_APP_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');

export function session(token = sessionStorage.getItem('token')) {
  try {
    const {userId, role, exp} = jwtDecode(token);
    if (!Number.isInteger(userId) || !Number.isFinite(exp) || exp * 1000 <= Date.now()) return null;
    return {userId, admin: String(role).split(/[\s,[\]]+/).includes('ROLE_ADMIN'), expires: exp * 1000};
  } catch {
    return null;
  }
}

export function signOut() {
  ['token', 'role', 'user'].forEach(key => sessionStorage.removeItem(key));
  window.location.replace('/login');
}

export async function api(path, method = 'GET', body) {
  const headers = {};
  const token = sessionStorage.getItem('token');
  if (token && !['/users/login','/users/register'].includes(path)) {
    if (session(token)) headers.Authorization = 'Bearer ' + token;
    else if (method !== 'GET') throw new Error('Sign in again to continue.');
  }
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch(base + path, {method, headers, body});
  if (!response.ok) {
    if (response.status === 401 && headers.Authorization && sessionStorage.getItem('token') === token) signOut();
    if ([429,502,504].includes(response.status) && (path.startsWith('/ai/') || path.startsWith('/discovery/'))) {
      const payload = await response.json().catch(()=>null);
      if (payload?.message?.startsWith('AI ')) {
        const providerError = new Error(payload.message);
        providerError.status = response.status;
        throw providerError;
      }
    }
    const error = new Error(({400:'Check the fields and try again.',401:'Check your email and password.',
      403:'Access denied.',404:'Page unavailable.',409:'Conflict. Copy your changes before reloading the latest version.',
      429:'Daily request limit reached. Try again after midnight UTC.',
      502:'The provider did not return a usable answer. Check usage before submitting again.',
      503:'This service is disabled or unavailable.',
      413:'Image too large.'})[response.status] || 'Request failed. Please try again.');
    error.status=response.status;
    throw error;
  }
  if (path.startsWith('/posts/images/') || path.endsWith('/preview')) return response.blob();
  return response.headers.get('content-type')?.includes('json') ? response.json() : response.text();
}

export const getDashboardStats = () => api('/dashboard');
export const getPostById = id => api('/posts/' + encodeURIComponent(id));
export const updatePost = (id, {postTitle, content, status, visibility, rowVersion, publishAt}) =>
  api((status || visibility ? '/publication' : '') + '/posts/' + encodeURIComponent(id),
    'PUT', {postTitle, content, status, visibility, rowVersion, publishAt});
export const searchPosts = (keyword, page, size) =>
  api('/posts/search?' + new URLSearchParams({keyword, page, size}));
