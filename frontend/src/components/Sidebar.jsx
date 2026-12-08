import React from 'react';
import { LayoutDashboard, UsersRound, ClipboardList, FileCheck2, LogOut, CircleHelp, Sparkles, ChevronRight, BriefcaseBusiness } from 'lucide-react';
import Brand from './Brand.jsx';

const adminItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Interns', icon: UsersRound },
  { label: 'Task board', icon: ClipboardList },
  { label: 'Submissions', icon: FileCheck2 }
];
const internItems = [{ label: 'My Tasks', icon: ClipboardList }];

export default function Sidebar({ user, page, setPage, onLogout, mobileOpen, onClose }) {
  const items = user.role === 'admin' ? adminItems : internItems;
  return <>
    {mobileOpen && <button className="mobile-scrim" onClick={onClose} aria-label="Close navigation"/>}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand /></div>
      <div className="workspace-switcher"><span className="workspace-avatar"><BriefcaseBusiness size={16}/></span><span><strong>Qubenix AI</strong><small>People workspace</small></span><ChevronRight size={15} className="workspace-chevron"/></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Main navigation">
        {items.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${page === label ? 'nav-item-active' : ''}`} onClick={() => { setPage(label); onClose?.(); }}><Icon size={18} strokeWidth={1.8}/><span>{label}</span>{label === 'Submissions' && <span className="nav-mini-dot"/>}</button>)}
      </nav>
      <div className="sidebar-grow"/>
      <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={16}/></div><strong>{user.role === 'admin' ? 'A little momentum goes a long way.' : 'Small steps. Strong work.'}</strong><p>{user.role === 'admin' ? 'Keep goals clear and feedback timely.' : 'Keep your tasks moving and share progress early.'}</p></div>
      <button className="nav-item sidebar-help" onClick={() => window.open('https://github.com/', '_blank', 'noopener,noreferrer')}><CircleHelp size={18}/><span>Help & resources</span></button>
      <div className="sidebar-user"><div className="avatar avatar-mint">{(user.name || 'Q').split(' ').map((v) => v[0]).join('').slice(0, 2).toUpperCase()}</div><div className="sidebar-user-copy"><strong>{user.name}</strong><small>{user.role === 'admin' ? 'Workspace admin' : 'Intern account'}</small></div><button className="icon-btn sidebar-logout" onClick={onLogout} aria-label="Log out" title="Log out"><LogOut size={17}/></button></div>
    </aside>
  </>;
}
