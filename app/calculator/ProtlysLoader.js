'use client';

import { forwardRef, memo, useEffect, useId, useImperativeHandle, useState } from 'react';

const Cup = memo(function Cup({ progress = null, size = 76, className = '' }) {
  const id = useId().replace(/:/g, '');
  const clipId = 'protlys-cup-' + id;
  const level = progress == null ? 0 : Math.max(0, Math.min(100, Number(progress) || 0));
  return (
    <svg className={className} width={size} height={size * 1.08} viewBox="0 0 88 96" role="img" aria-label="Protlys cup">
      <defs><clipPath id={clipId}><path d="M15 10h47v55c0 12-8 20-20 20H35c-12 0-20-8-20-20z" /></clipPath></defs>
      <path d="M62 25h8c10 0 13 7 13 15s-5 16-15 16h-7" fill="none" stroke="var(--protlys-text)" strokeWidth="7" strokeLinecap="round" />
      <path d="M15 10h47v55c0 12-8 20-20 20H35c-12 0-20-8-20-20z" fill="var(--protlys-surface)" stroke="var(--protlys-text)" strokeWidth="5" strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="13" y={progress == null ? 10 : 85 - (level * .72)} width="52" height={progress == null ? 77 : level * .72 + 2} fill="var(--protlys-cup-green)" className={progress == null ? 'protlys-cup-liquid' : ''} />
        {progress == null ? <path d="M13 45q7-4 14 0t14 0t14 0t14 0" fill="none" stroke="var(--protlys-cup-green)" strokeWidth="3" className="protlys-cup-wave" /> : null}
      </g>
      <path d="M15 10h47v55c0 12-8 20-20 20H35c-12 0-20-8-20-20z" fill="none" stroke="var(--protlys-text)" strokeWidth="5" strokeLinejoin="round" />
      <text x="38.5" y="59" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="43" fontWeight="900" fill="var(--protlys-text)">P</text>
    </svg>
  );
});

const ProtlysLoaderInner = forwardRef(function ProtlysLoader({ variant = 'mascot', label = 'Loading your Hub', status, progress = null, onRetry, className = '' }, ref) {
  const [value, setValue] = useState(progress);
  const [statusIndex, setStatusIndex] = useState(0);
  useEffect(() => {
    if (variant !== 'full' || status || progress != null) return undefined;
    const timer = window.setInterval(() => setStatusIndex(index => (index + 1) % 4), 1800);
    return () => window.clearInterval(timer);
  }, [variant, status, progress]);
  useImperativeHandle(ref, () => ({ setProgress: next => setValue(Math.max(0, Math.min(100, Number(next) || 0))) }), []);
  const current = progress == null ? value : progress;
  if (variant === 'button') return <span className={'protlys-loader-button ' + className} role="status"><Cup size={19} /> <span>Posting</span></span>;
  const loadingStatuses = ['Starting up', 'Loading your Hub', 'Almost there', 'Ready'];
  if (variant === 'full') return (
    <main className={'protlys-loader-full ' + className} role="status" aria-live="polite" aria-busy="true">
      <div className="protlys-loader-brand"><Cup size={64} /><span>ROTLYS</span></div>
      <div className="protlys-loader-track" role="progressbar" aria-label="Loading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={current == null ? undefined : current}>
        <span className={current == null ? 'is-looping' : ''} style={current == null ? undefined : { width: current + '%' }} />
      </div>
      <p className="protlys-loader-status">{status || (progress == null ? loadingStatuses[statusIndex] : label)}</p>
    </main>
  );
  if (variant === 'offline') return (
    <div className={'protlys-loader-offline ' + className} role="status">
      <Cup size={58} progress={0} />
      <strong>You're offline</strong>
      <span>Showing your last saved feed.</span>
      {onRetry ? <button type="button" onClick={onRetry}>Try again</button> : null}
    </div>
  );
  if (variant === 'inline') return <span className={'protlys-loader protlys-loader-inline ' + className} role="status" aria-label={label}><span className="protlys-loader-mascot"><Cup size={32} className="protlys-loader-svg" /></span></span>;
  return <div className={'protlys-loader ' + className} aria-hidden="true"><div className="protlys-loader-mascot"><Cup size={130} className="protlys-loader-svg" /></div></div>;
});

ProtlysLoaderInner.displayName = 'ProtlysLoader';
export const ProtlysLoader = memo(ProtlysLoaderInner);
ProtlysLoader.displayName = 'ProtlysLoader';
export default ProtlysLoader;
