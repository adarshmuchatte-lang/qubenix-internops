import React from 'react';
import { Orbit } from 'lucide-react';

export default function Brand({ compact = false, light = true }) {
  return <div className={`brand-lockup ${compact ? 'brand-lockup-compact' : ''} ${light ? 'brand-light' : 'brand-dark'}`}>
    <span className="brand-mark"><Orbit size={21} strokeWidth={2.2} /></span>
    {!compact && <span className="brand-copy"><strong>intern<span>ops</span></strong><small>QUBENIX WORKSPACE</small></span>}
  </div>;
}
