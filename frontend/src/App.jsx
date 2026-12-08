import React, { useCallback, useEffect, useState } from 'react';
import { Bell, ChevronDown, Search, Command, Menu, RefreshCw, ArrowUpRight, CircleHelp, LogOut, Wifi, WifiOff } from 'lucide-react';
import { api } from './lib/api.js';
import Brand from './components/Brand.jsx';
import Sidebar from './components/Sidebar.jsx';
import Toast from './components/Toast.jsx';
import LoginPage from './pages/LoginPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import InternsPage from './pages/InternsPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import InternWorkspace from './pages/InternWorkspace.jsx';

const readSession = () => { try { return JSON.parse(localStorage.getItem('internops-session') || 'null'); } catch { return null; } };
const pageMeta = {
  Overview: ['Overview', 'A clear view of your people and progress'],
  Interns: ['Intern directory', 'People are the heart of every good team'],
  'Task board': ['Task board', 'Make the next step obvious'],
  Submissions: ['Submission inbox', 'Thoughtful feedback moves good work forward'],
  'My Tasks': ['My workspace', 'Your focus, your progress']
};

export default function App() {
  const [session, setSession] = useState(readSession);
  const [page, setPage] = useState(() => readSession()?.user?.role === 'intern' ? 'My Tasks' : 'Overview');
  const [dashboard, setDashboard] = useState(null);
  const [interns, setInterns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [initialLoading, setInitialLoading] = useState(Boolean(readSession()?.token));
  const [busy, setBusy] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [toast, setToast] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');

  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    const handleShortcuts = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, []);
  const notify = useCallback((message, type = 'success') => setToast({ message, type, id: Date.now() }), []);

  const loadWorkspace = useCallback(async (quiet = false) => {
    if (!session?.token) return;
    if (!quiet) setInitialLoading(true);
    try {
      const [me] = await Promise.all([api('/auth/me')]);
      const user = me.user;
      const nextSession = { ...session, user };
      setSession(nextSession);
      localStorage.setItem('internops-session', JSON.stringify(nextSession));
      if (user.role === 'admin') {
        const [dashboardData, internData, taskData] = await Promise.all([api('/dashboard'), api('/interns'), api('/tasks')]);
        setDashboard(dashboardData); setInterns(internData); setTasks(taskData);
      } else {
        const taskData = await api('/tasks');
        setTasks(taskData); setDashboard(null); setInterns([]);
      }
      setApiStatus('online');
    } catch (error) {
      setApiStatus('offline');
      if ([401, 403].includes(error.status) || !session?.user) {
        localStorage.removeItem('internops-session'); setSession(null);
      }
      if (!quiet) notify(error.message || 'Could not load workspace data.', 'error');
      throw error;
    } finally {
      setInitialLoading(false);
    }
  }, [session?.token]);

  useEffect(() => {
    if (!session?.token) { setInitialLoading(false); setApiStatus('offline'); return; }
    loadWorkspace(false).catch(() => {});
    const checkHealth = async () => {
      try { await api('/health'); setApiStatus('online'); } catch { setApiStatus('offline'); }
    };
    checkHealth();
  }, [session?.token]);

  const handleLogin = async (credentials) => {
    setLoginLoading(true); setLoginError('');
    try {
      const result = await api('/auth/login', { method: 'POST', body: credentials });
      const nextSession = { token: result.token, user: result.user };
      localStorage.setItem('internops-session', JSON.stringify(nextSession));
      setSession(nextSession); setPage(result.user.role === 'admin' ? 'Overview' : 'My Tasks');
      return result;
    } catch (error) { setLoginError(error.message); throw error; }
    finally { setLoginLoading(false); }
  };

  const logout = () => {
    setProfileMenuOpen(false);
    localStorage.removeItem('internops-session'); setSession(null); setDashboard(null); setInterns([]); setTasks([]); setPage('Overview'); setMobileOpen(false); notify('You have been signed out.');
  };

  const mutate = async (operation, successMessage, refresh = true) => {
    setBusy(true);
    try {
      const result = await operation();
      if (refresh) await loadWorkspace(true);
      if (successMessage) notify(successMessage);
      return result;
    } catch (error) {
      notify(error.message || 'Something went wrong. Please try again.', 'error');
      throw error;
    } finally { setBusy(false); }
  };

  const createIntern = (payload) => mutate(() => api('/interns', { method: 'POST', body: payload }), 'Intern profile and login created.');
  const updateIntern = (id, payload) => mutate(() => api(`/interns/${id}`, { method: 'PATCH', body: payload }), 'Intern profile updated.');
  const deleteIntern = (id) => mutate(() => api(`/interns/${id}`, { method: 'DELETE' }), 'Intern and their assigned tasks deleted.').catch(() => {});
  const createTask = (payload) => mutate(() => api('/tasks', { method: 'POST', body: payload }), 'Task assigned successfully.');
  const updateTask = (id, payload) => mutate(() => api(`/tasks/${id}`, { method: 'PATCH', body: payload }), 'Task updated.');
  const deleteTask = (id) => mutate(() => api(`/tasks/${id}`, { method: 'DELETE' }), 'Task deleted.').catch(() => {});
  const reviewTask = (id, payload) => mutate(() => api(`/tasks/${id}/review`, { method: 'PATCH', body: payload }), payload.decision === 'Approved' ? 'Submission approved and task completed.' : 'Revision request sent to the intern.');
  const submitTask = (id, payload) => mutate(() => api(`/tasks/${id}/submission`, { method: 'POST', body: payload }), 'Your work has been submitted for review.');

  if (!session?.token) return <><LoginPage onLogin={handleLogin} loading={loginLoading} error={loginError}/><Toast toast={toast} onClose={closeToast}/></>;
  if (initialLoading && !session?.user) return <div className="app-loading"><div className="loading-brand"><Brand/></div><div className="loading-orbit"/><strong>Getting your workspace ready</strong><p>Bringing your people and progress together…</p></div>;
  if (initialLoading && session?.user && !dashboard && session.user.role === 'admin') return <div className="app-loading"><div className="loading-brand"><Brand/></div><div className="loading-orbit"/><strong>Getting your workspace ready</strong><p>Loading your team and the latest assignments…</p></div>;

  const user = session.user;
  const filteredTasks = globalSearch ? tasks.filter((task) => `${task.title} ${task.intern?.name || ''} ${task.description || ''}`.toLowerCase().includes(globalSearch.toLowerCase())) : tasks;
  const selectedPage = user.role === 'intern' ? 'My Tasks' : page;
  const renderPage = () => {
    if (user.role === 'intern') return <InternWorkspace user={user} tasks={filteredTasks} onSubmit={submitTask} busy={busy}/>;
    if (selectedPage === 'Interns') return <InternsPage interns={interns} onCreate={createIntern} onUpdate={updateIntern} onDelete={deleteIntern} busy={busy}/>;
    if (selectedPage === 'Task board') return <TasksPage tasks={filteredTasks} interns={interns} onCreate={createTask} onUpdate={updateTask} onDelete={deleteTask} onReview={reviewTask} busy={busy}/>;
    if (selectedPage === 'Submissions') return <TasksPage mode="submissions" tasks={filteredTasks} interns={interns} onCreate={createTask} onUpdate={updateTask} onDelete={deleteTask} onReview={reviewTask} busy={busy}/>;
    return <Dashboard data={dashboard} user={user} onOpenTaskBoard={() => setPage('Task board')} onOpenSubmissions={() => setPage('Submissions')}/>;
  };
  const meta = pageMeta[selectedPage] || pageMeta.Overview;

  return <div className="app-shell">
    <Sidebar user={user} page={selectedPage} setPage={setPage} onLogout={logout} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}/>
    <div className="main-column"><header className="topbar"><div className="topbar-left"><button className="icon-btn mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{meta[0]}</strong></div><p className="topbar-subtitle">{meta[1]}</p></div><div className="topbar-actions"><div className={`api-status ${apiStatus === 'online' ? 'api-online' : apiStatus === 'checking' ? 'api-checking' : 'api-offline'}`} title={apiStatus === 'online' ? 'API connected' : apiStatus === 'checking' ? 'Checking API' : 'API unavailable'}>{apiStatus === 'online' ? <Wifi size={14}/> : <WifiOff size={14}/>}<span>{apiStatus === 'online' ? 'Connected' : apiStatus === 'checking' ? 'Checking' : 'Offline'}</span></div><div className={`topbar-search ${searchOpen ? 'topbar-search-open' : ''}`}>{searchOpen ? <><Search size={16}/><input autoFocus value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} placeholder="Search tasks…" onKeyDown={(e) => { if (e.key === 'Escape') { setSearchOpen(false); setGlobalSearch(''); } }}/><button className="icon-btn" onClick={() => { setSearchOpen(false); setGlobalSearch(''); }} aria-label="Close search">×</button></> : <button className="search-launch" onClick={() => setSearchOpen(true)}><Search size={16}/><span>Search tasks</span><kbd><Command size={10}/> K</kbd></button>}</div><button className="icon-btn topbar-notification" onClick={() => user.role === 'admin' ? setPage('Submissions') : notify('Your latest submission status is shown on each task card.')} aria-label="Open notifications"><Bell size={18}/>{user.role === 'admin' && tasks.some((task) => task.submission?.status === 'Pending Review') && <i/>}</button><div className="topbar-divider"/><div className="profile-menu-wrap"><button className="topbar-profile" onClick={() => setProfileMenuOpen((open) => !open)} title="Open account menu" aria-expanded={profileMenuOpen} aria-haspopup="menu"><span className="avatar avatar-sm avatar-mint">{user.name.split(' ').map((v) => v[0]).join('').slice(0, 2).toUpperCase()}</span><span className="topbar-profile-copy"><strong>{user.name}</strong><small>{user.role === 'admin' ? 'Administrator' : 'Intern'}</small></span><ChevronDown size={15}/></button>{profileMenuOpen && <div className="profile-menu" role="menu"><div className="profile-menu-identity"><strong>{user.name}</strong><small>{user.email}</small><span>{user.role === 'admin' ? 'Administrator account' : 'Intern account'}</span></div><button role="menuitem" onClick={logout}><LogOut size={15}/> Sign out</button></div>}</div></div></header>
      <main className="app-content">{initialLoading && <div className="refresh-strip"><RefreshCw size={13}/> Syncing latest data…</div>}{renderPage()}</main>
      <footer className="app-footer"><span><span className="footer-live-dot"/> Your workspace is ready for the next good thing.</span><span>INTERNOPS <i/> QUBENIX AI</span></footer>
    </div>
    <Toast toast={toast} onClose={closeToast}/>
  </div>;
}
