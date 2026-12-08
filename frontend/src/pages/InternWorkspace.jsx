import React, { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, ExternalLink, FileText, Flag, Link2, MessageSquareText, Send, Sparkles, Target, X } from 'lucide-react';
import Modal from '../components/Modal.jsx';

const prettyDate = (date) => date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const statusClass = (status = '') => status.toLowerCase().replaceAll(' ', '-');
const priorityClass = (priority = '') => priority.toLowerCase();

function SubmitWorkForm({ task, onClose, onSubmit, busy }) {
  const [description, setDescription] = useState(task.submission?.description || '');
  const [url, setUrl] = useState(task.submission?.url || '');
  const [error, setError] = useState('');
  const submit = async (event) => { event.preventDefault(); setError(''); if (description.trim().length < 10 && !url.trim()) return setError('Add a description of at least 10 characters or provide a valid link.'); if (url.trim() && !/^https?:\/\//i.test(url.trim())) return setError('Use a full link starting with https:// or http://.'); try { await onSubmit(task._id, { description: description.trim() || 'Please review the work linked below.', url: url.trim() }); onClose(); } catch (err) { setError(err.message || 'Could not submit your work.'); } };
  return <form className="form-stack" onSubmit={submit}>
    <div className="submission-task-context"><span className="task-small-icon"><Target size={17}/></span><span><strong>{task.title}</strong><small>Due {prettyDate(task.deadline)} · {task.priority} priority</small></span></div>
    <label className="field"><span>What did you complete?</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} maxLength={3000} placeholder="Summarise your approach, what you built and anything the reviewer should know…"/><small className="field-hint">A concise summary makes it easier for your reviewer to assess the work.</small></label>
    <label className="field"><span>GitHub or document URL <small>(optional)</small></span><span className="input-with-icon"><Link2 size={16}/><input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/username/project" maxLength={2048}/></span></label>
    <div className="inline-notice"><FileText size={15}/><span>Submit only links that your reviewer can access. Never include passwords or private tokens.</span></div>
    {error && <div className="form-error" role="alert"><X size={15}/>{error}</div>}
    <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit for review'}<Send size={15}/></button></div>
  </form>;
}

export default function InternWorkspace({ user, tasks = [], onSubmit, busy }) {
  const [filter, setFilter] = useState('All tasks');
  const [modal, setModal] = useState(null);
  const activeTasks = tasks.filter((task) => task.status !== 'Completed');
  const completed = tasks.filter((task) => task.status === 'Completed').length;
  const pendingReview = tasks.filter((task) => task.submission?.status === 'Pending Review').length;
  const filtered = useMemo(() => tasks.filter((task) => filter === 'All tasks' || (filter === 'To do' && task.status === 'Pending') || (filter === 'In progress' && task.status === 'In Progress') || (filter === 'Completed' && task.status === 'Completed')), [tasks, filter]);
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';
  return <div className="page-stack intern-workspace-page">
    <section className="intern-hero"><div className="intern-hero-copy"><div className="eyebrow eyebrow-light"><span className="eyebrow-dot"/> YOUR PERSONAL WORKSPACE</div><h1>{greeting}, {user.name.split(' ')[0]} <span>✦</span></h1><p>Your work matters. Here’s your focus for today.</p><div className="intern-hero-pills"><span><Target size={14}/>{activeTasks.length} active tasks</span><span><CheckCircle2 size={14}/>{completed} completed</span></div></div><div className="intern-hero-art"><div className="hero-art-orbit"/><div className="hero-art-orbit hero-art-orbit-two"/><div className="hero-art-center"><Sparkles size={26}/></div><span className="floating-note floating-note-top"><CheckCircle2 size={14}/> Keep going</span><span className="floating-note floating-note-bottom"><Flag size={14}/> One thing at a time</span></div></section>
    <section className="section-head"><div><div className="section-kicker">YOUR ASSIGNMENTS</div><h2>Make progress, one task at a time</h2></div><span className="soft-counter"><Clock3 size={15}/>{activeTasks.length} open</span></section>
    <section className="intern-stat-grid"><div className="intern-stat-card"><span className="task-summary-icon task-summary-blue"><ClipboardMark/></span><div><strong>{tasks.length}</strong><small>Total assigned</small></div></div><div className="intern-stat-card"><span className="task-summary-icon task-summary-amber"><Clock3 size={18}/></span><div><strong>{tasks.filter((task) => task.status === 'Pending').length}</strong><small>To get started</small></div></div><div className="intern-stat-card"><span className="task-summary-icon task-summary-violet"><MessageSquareText size={18}/></span><div><strong>{pendingReview}</strong><small>Awaiting review</small></div></div><div className="intern-stat-card"><span className="task-summary-icon task-summary-green"><CheckCircle2 size={18}/></span><div><strong>{completed}</strong><small>Delivered</small></div></div></section>
    <section className="intern-task-section"><div className="intern-filter-tabs" role="tablist" aria-label="Filter tasks">{['All tasks', 'To do', 'In progress', 'Completed'].map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'filter-tab-active' : ''} onClick={() => setFilter(item)}>{item}<span>{item === 'All tasks' ? tasks.length : item === 'To do' ? tasks.filter((task) => task.status === 'Pending').length : item === 'In progress' ? tasks.filter((task) => task.status === 'In Progress').length : completed}</span></button>)}</div>
      <div className="intern-task-grid">{filtered.map((task) => {
        const overdue = task.status !== 'Completed' && new Date(task.deadline) < now;
        const submissionStatus = task.submission?.status || 'Not Submitted';
        const canSubmit = task.status !== 'Completed';
        return <article className={`intern-task-card ${task.status === 'Completed' ? 'intern-task-done' : ''}`} key={task._id}><div className="intern-task-top"><span className={`task-status-symbol ${task.status === 'Completed' ? 'task-symbol-done' : task.status === 'In Progress' ? 'task-symbol-progress' : 'task-symbol-pending'}`}>{task.status === 'Completed' ? <CheckCircle2 size={17}/> : task.status === 'In Progress' ? <Clock3 size={17}/> : <Target size={17}/>}</span><span className={`priority-pill priority-${priorityClass(task.priority)}`}><i/>{task.priority}</span></div><h3>{task.title}</h3><p className="intern-task-description">{task.description}</p><div className="intern-task-meta"><span className={overdue ? 'deadline-late' : ''}><CalendarDays size={14}/>{overdue ? 'Overdue · ' : 'Due '}{prettyDate(task.deadline)}</span><span className={`status-pill status-${statusClass(task.status)}`}><i/>{task.status}</span></div>
          {task.submission?.reviewNote && <div className="review-feedback"><span><MessageSquareText size={14}/> Reviewer feedback</span><p>{task.submission.reviewNote}</p></div>}
          {task.submission?.url && <a href={task.submission.url} className="submitted-link" target="_blank" rel="noreferrer"><ExternalLink size={14}/> View your submitted link</a>}
          {!!task.submissionHistory?.length && <details className="intern-submission-history"><summary>View previous attempts <span>{task.submissionHistory.length}</span></summary><div className="intern-submission-history-list">{[...task.submissionHistory].reverse().map((attempt, index) => <article key={`${attempt.submittedAt || 'attempt'}-${index}`}><div><strong>Attempt {task.submissionHistory.length - index}</strong><time>{prettyDate(attempt.submittedAt)}</time></div><span className={`submission-state state-${statusClass(attempt.status)}`}><i/>{attempt.status || 'Submitted'}</span>{attempt.description && <p>{attempt.description}</p>}{attempt.reviewNote && <p className="history-feedback">Feedback: {attempt.reviewNote}</p>}{attempt.url && <a href={attempt.url} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Open previous link</a>}</article>)}</div></details>}
          <div className="intern-task-footer"><span className={`submission-state state-${statusClass(submissionStatus)}`}><i/>{submissionStatus}</span>{canSubmit && <button className="button button-primary button-sm" onClick={() => setModal({ task })}>{task.submission?.submittedAt ? 'Update submission' : 'Submit work'}<ArrowRight size={14}/></button>}</div>
        </article>;
      })}</div>
      {!filtered.length && <div className="empty-state"><span className="empty-icon"><CheckCircle2 size={23}/></span><strong>{tasks.length ? 'Nothing in this view' : 'Your next chapter starts here'}</strong><p>{tasks.length ? 'Try another task filter.' : 'Your administrator has not assigned any tasks yet. Once work is assigned, it will show up here.'}</p></div>}
    </section>
    <div className="page-bottom-caption"><span>DO GREAT WORK <i/> SHARE YOUR PROGRESS</span><span><ExternalLink size={14}/> Add a repository link when you submit code.</span></div>
    {modal && <Modal title="Submit your work" subtitle="Share what you did and give your reviewer enough context." onClose={() => setModal(null)}><SubmitWorkForm task={modal.task} onClose={() => setModal(null)} onSubmit={onSubmit} busy={busy}/></Modal>}
  </div>;
}

function ClipboardMark() { return <FileText size={18}/>; }
