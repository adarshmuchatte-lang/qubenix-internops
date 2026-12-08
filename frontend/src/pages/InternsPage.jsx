import React, { useMemo, useState } from 'react';
import { Search, Plus, UsersRound, MoreHorizontal, Pencil, Trash2, Mail, Phone, CalendarDays, ArrowUpRight, ArrowDownWideNarrow, Filter, UserRound, X, KeyRound } from 'lucide-react';
import Modal from '../components/Modal.jsx';

const today = () => new Date().toISOString().slice(0, 10);
const initials = (name = '') => name.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
const palettes = ['avatar-lavender', 'avatar-green', 'avatar-peach', 'avatar-blue', 'avatar-pink'];
const prettyDate = (date) => date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function InternForm({ intern, onCancel, onSubmit, busy }) {
  const [form, setForm] = useState({ name: intern?.name || '', email: intern?.email || '', phone: intern?.phone || '', department: intern?.department || 'Engineering', joiningDate: intern?.joiningDate ? new Date(intern.joiningDate).toISOString().slice(0, 10) : today(), status: intern?.status || 'Active', initialPassword: '' });
  const [error, setError] = useState('');
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (form.name.trim().length < 2) return setError('Please enter the intern’s full name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Enter a valid email address.');
    if (form.phone.trim().length < 5) return setError('Enter a valid contact number.');
    if (!form.department) return setError('Choose a department.');
    if (!intern && form.initialPassword.length < 10) return setError('Initial password must contain at least 10 characters.');
    if (intern && form.initialPassword && form.initialPassword.length < 10) return setError('A new password must contain at least 10 characters.');
    try {
      const payload = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), department: form.department, joiningDate: form.joiningDate, status: form.status };
      if (form.initialPassword) payload.initialPassword = form.initialPassword;
      await onSubmit(payload);
    } catch (err) { setError(err.message || 'Could not save the intern.'); }
  };
  return <form className="form-stack" onSubmit={submit}>
    <div className="form-intro"><div className="form-icon"><UserRound size={19}/></div><p>{intern ? 'Update profile details and account access.' : 'Add a teammate to the workspace and provision their sign-in.'}</p></div>
    <div className="form-grid"><label className="field field-span-2"><span>Full name</span><input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Priya Sharma" required maxLength={120}/></label>
    <label className="field"><span>Email address</span><input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@company.com" required maxLength={254}/></label>
    <label className="field"><span>Phone number</span><input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98765 43210" required maxLength={30}/></label>
    <label className="field"><span>Department</span><select value={form.department} onChange={(e) => set('department', e.target.value)}><option>Engineering</option><option>Product</option><option>Design</option><option>Data & AI</option><option>Marketing</option><option>Operations</option><option>Human Resources</option><option>Finance</option></select></label>
    <label className="field"><span>Joining date</span><span className="input-with-icon"><CalendarDays size={16}/><input type="date" value={form.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} required/></span></label>
    <label className="field"><span>Account status</span><select value={form.status} onChange={(e) => set('status', e.target.value)}><option>Active</option><option>Inactive</option></select></label>
    <label className="field"><span>{intern ? 'Reset password (optional)' : 'Initial password'}</span><span className="input-with-icon"><KeyRound size={16}/><input type="password" autoComplete="new-password" value={form.initialPassword} onChange={(e) => set('initialPassword', e.target.value)} placeholder={intern ? 'Leave blank to keep current' : 'At least 10 characters'} required={!intern} minLength={intern ? 0 : 10}/></span></label></div>
    {!intern && <div className="inline-notice"><KeyRound size={15}/><span>Share the initial password securely with the intern. It cannot be recovered from the database.</span></div>}
    {error && <div className="form-error" role="alert"><X size={15}/>{error}</div>}
    <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Saving…' : intern ? 'Save changes' : 'Add intern'}<ArrowUpRight size={16}/></button></div>
  </form>;
}

export default function InternsPage({ interns = [], onCreate, onUpdate, onDelete, busy }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [departmentFilter, setDepartmentFilter] = useState('All departments');
  const [sortBy, setSortBy] = useState('recent');
  const [modal, setModal] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [notice, setNotice] = useState('');
  const departments = [...new Set(interns.map((i) => i.department).filter(Boolean))].sort();
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = interns.filter((intern) => (!q || [intern.name, intern.email, intern.department].some((v) => (v || '').toLowerCase().includes(q))) && (statusFilter === 'All statuses' || intern.status === statusFilter) && (departmentFilter === 'All departments' || intern.department === departmentFilter));
    return list.sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : sortBy === 'oldest' ? new Date(a.joiningDate) - new Date(b.joiningDate) : new Date(b.createdAt || b.joiningDate) - new Date(a.createdAt || a.joiningDate));
  }, [interns, search, statusFilter, departmentFilter, sortBy]);
  const save = async (payload) => {
    if (modal?.intern) {
      await onUpdate(modal.intern._id, payload);
      setModal(null);
    } else {
      const result = await onCreate(payload);
      if (result?.provisionedCredentials) {
        setNotice(`Account created for ${result.provisionedCredentials.email}. Initial password: ${result.provisionedCredentials.initialPassword}`);
      }
      setModal(null);
    }
  };
  const remove = async (intern) => {
    setSelectedMenu(null);
    if (!window.confirm(`Delete ${intern.name}? This also removes their login and assigned tasks.`)) return;
    await onDelete(intern._id);
  };
  return <div className="page-stack">
    <section className="page-intro-row"><div><div className="section-kicker">PEOPLE & PERMISSIONS</div><h1>Intern directory</h1><p>Get to know your team, manage profiles and keep access up to date.</p></div><button className="button button-primary" onClick={() => setModal({ intern: null })}><Plus size={17}/> Add intern</button></section>
    <section className="directory-summary"><div className="directory-summary-icon"><UsersRound size={20}/></div><div><strong>{interns.length} teammates in your directory</strong><p>Manage intern profiles and access in one place.</p></div><div className="directory-summary-stats"><span><i className="summary-dot dot-green"/>{interns.filter((i) => i.status === 'Active').length} active</span><span><i className="summary-dot dot-gray"/>{interns.filter((i) => i.status !== 'Active').length} inactive</span></div></section>
    {notice && <div className="credential-notice"><div><KeyRound size={17}/><span>{notice}</span></div><button className="icon-btn" onClick={() => setNotice('')} aria-label="Dismiss"><X size={17}/></button></div>}
    <section className="panel directory-panel"><div className="directory-toolbar"><div className="search-control"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or department…" aria-label="Search interns"/>{search && <button className="icon-btn" onClick={() => setSearch('')} aria-label="Clear search"><X size={15}/></button>}</div><div className="toolbar-filters"><span className="filter-label"><Filter size={14}/> Filters</span><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status"><option>All statuses</option><option>Active</option><option>Inactive</option></select><select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} aria-label="Filter by department"><option>All departments</option>{departments.map((dept) => <option key={dept}>{dept}</option>)}</select><select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort interns"><option value="recent">Recently added</option><option value="name">Name A–Z</option><option value="oldest">Joining date</option></select></div></div>
      <div className="table-scroll"><table className="data-table intern-table"><thead><tr><th>Intern</th><th>Department</th><th>Contact</th><th>Joining date</th><th>Tasks delivered</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map((intern, index) => <tr key={intern._id}><td><div className="person-profile-cell"><span className={`avatar ${palettes[index % palettes.length]}`}>{initials(intern.name)}</span><span><strong>{intern.name}</strong><small><Mail size={12}/>{intern.email}</small></span></div></td><td><span className="department-label"><span className="department-mini-icon"><UsersRound size={13}/></span>{intern.department}</span></td><td><span className="phone-label"><Phone size={13}/>{intern.phone}</span></td><td>{prettyDate(intern.joiningDate)}</td><td><div className="task-progress-label"><strong>{intern.taskStats?.completed || 0}</strong><span> / {intern.taskStats?.assigned || 0}</span><span className="task-progress-mini"><i style={{ width: `${intern.taskStats?.assigned ? (intern.taskStats.completed / intern.taskStats.assigned) * 100 : 0}%` }}/></span></div></td><td><span className={`status-pill ${intern.status === 'Active' ? 'status-active' : 'status-inactive'}`}><i/>{intern.status}</span></td><td className="action-cell"><div className="row-menu-wrap"><button className="icon-btn row-menu-trigger" onClick={() => setSelectedMenu(selectedMenu === intern._id ? null : intern._id)} aria-label={`Actions for ${intern.name}`}><MoreHorizontal size={18}/></button>{selectedMenu === intern._id && <><button className="menu-dismiss" onClick={() => setSelectedMenu(null)} aria-label="Close menu"/><div className="row-menu"><button onClick={() => { setSelectedMenu(null); setModal({ intern }); }}><Pencil size={15}/> Edit profile</button><button className="danger-action" onClick={() => remove(intern)}><Trash2 size={15}/> Delete intern</button></div></>}</div></td></tr>)}</tbody></table></div>
      {filtered.length === 0 && <div className="empty-state"><span className="empty-icon"><UsersRound size={22}/></span><strong>{interns.length ? 'No matches found' : 'Your team starts here'}</strong><p>{interns.length ? 'Try a different search or adjust the filters.' : 'Add your first intern to start assigning meaningful work.'}</p>{!interns.length && <button className="button button-primary" onClick={() => setModal({ intern: null })}><Plus size={16}/> Add your first intern</button>}</div>}
      <footer className="table-footer"><span>Showing <strong>{filtered.length}</strong> of <strong>{interns.length}</strong> interns</span><span className="table-footer-note"><ArrowDownWideNarrow size={14}/> Profiles update in real time after each save</span></footer>
    </section>
    <div className="page-bottom-caption"><span>PEOPLE FIRST <i/> ACCESS CONTROLLED</span><span>Directory data is stored securely in your workspace database.</span></div>
    {modal && <Modal title={modal.intern ? 'Edit intern profile' : 'Add a new intern'} subtitle={modal.intern ? 'Keep profile information accurate and current.' : 'A new profile and intern login will be created together.'} onClose={() => setModal(null)}><InternForm intern={modal.intern} onCancel={() => setModal(null)} onSubmit={save} busy={busy}/></Modal>}
  </div>;
}
