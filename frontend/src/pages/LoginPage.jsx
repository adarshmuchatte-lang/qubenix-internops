import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, Zap, UsersRound, CheckCircle2, Orbit } from 'lucide-react';
import Brand from '../components/Brand.jsx';

export default function LoginPage({ onLogin, loading, error }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const submit = async (event) => {
    event.preventDefault(); setLocalError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setLocalError('Enter a valid work email address.');
    if (!password) return setLocalError('Enter your password to continue.');
    try { await onLogin({ email: email.trim(), password }); } catch (err) { setLocalError(err.message || 'Unable to sign in.'); }
  };
  return <main className="login-screen">
    <section className="login-showcase"><div className="login-showcase-top"><Brand/><span className="showcase-version"><span/> PEOPLE OPERATIONS, REIMAGINED</span></div><div className="login-showcase-copy"><div className="showcase-kicker"><Sparkles size={15}/> CLARITY IN EVERYDAY WORK</div><h1>Great work<br/>starts with <em>good<br/>momentum.</em></h1><p>A calmer place to support people, build skills and move meaningful work forward.</p><div className="showcase-proof-row"><div className="proof-avatars"><i>AM</i><i>SI</i><i>KM</i><i>+</i></div><div><strong>People. Progress. Purpose.</strong><small>One thoughtful workspace.</small></div></div></div><div className="login-showcase-art" aria-hidden="true"><div className="showcase-grid"/><div className="showcase-sphere"><div className="sphere-line sphere-line-a"/><div className="sphere-line sphere-line-b"/><div className="sphere-glow"/><Orbit size={58} strokeWidth={1.1}/></div><div className="showcase-floating showcase-float-one"><span className="float-check"><CheckCircle2 size={16}/></span><span><b>Progress, made visible</b><small>Small wins add up</small></span></div><div className="showcase-floating showcase-float-two"><span className="float-zap"><Zap size={16}/></span><span><b>Work in flow</b><small>Less chasing, more doing</small></span></div></div><footer className="login-showcase-footer"><span><ShieldCheck size={14}/> ROLE-BASED ACCESS</span><span>BUILT FOR BETTER WORK <i/></span></footer></section>
    <section className="login-form-side"><div className="login-mobile-brand"><Brand/></div><div className="login-form-wrap"><div className="login-form-heading"><span className="login-icon"><LockKeyhole size={20}/></span><span className="section-kicker">SECURE WORKSPACE</span><h2>Welcome back<span>.</span></h2><p>Sign in to your InternOps workspace.</p></div><form className="login-form" onSubmit={submit}>
      <label className="field"><span>Work email</span><span className="input-with-icon login-input-icon"><Mail size={17}/><input type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required/></span></label>
      <label className="field"><span>Password</span><span className="input-with-icon login-input-icon"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required/><button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
      {(localError || error) && <div className="login-error" role="alert">{localError || error}</div>}
      <button className="button button-primary login-submit" type="submit" disabled={loading}>{loading ? <><span className="button-spinner"/>Signing you in…</> : <>Sign in to workspace <ArrowRight size={17}/></>}</button>
    </form><div className="login-divider"><span/>SECURE SIGN IN<span/></div><div className="login-security-note"><ShieldCheck size={17}/><p><strong>Your workspace, kept private.</strong><br/>Your access is protected by role-based authentication and secure password verification.</p></div><div className="login-help"><UsersRound size={15}/><span>Need access? Ask your workspace administrator to create your account.</span></div></div><footer className="login-form-footer"><span>© {new Date().getFullYear()} Qubenix InternOps</span><span>Thoughtfully built for teams.</span></footer></section>
  </main>;
}
