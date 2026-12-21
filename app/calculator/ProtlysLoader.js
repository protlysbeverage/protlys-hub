'use client';

import { forwardRef, memo, useEffect, useId, useImperativeHandle, useState } from 'react';

const Cup = memo(function Cup({ progress = null, size = 76, className = '' }) {
  const id = useId().replace(/:/g, '');
  const clipId = 'protlys-glass-' + id;
  const level = progress == null ? 0 : Math.max(0, Math.min(100, Number(progress) || 0));
  const glassPath = 'M18 12 H70 L63 78 Q62 88 54 88 H34 Q26 88 25 78 Z';
  return (
    <svg className={className} width={size} height={size * 1.08} viewBox="0 0 88 96" role="img" aria-label="Protlys glass">
      <defs><clipPath id={clipId}><path d={glassPath} /></clipPath></defs>
      <path d={glassPath} fill="var(--protlys-surface)" stroke="var(--protlys-text)" strokeWidth="4" strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="16" y={progress == null ? 12 : 88 - (level * .76)} width="56" height={progress == null ? 78 : level * .76 + 2} fill="var(--protlys-cup-green)" className={progress == null ? 'protlys-cup-liquid' : ''} />
        {progress == null ? <path d="M17 47q7-4 14 0t14 0t14 0t14 0" fill="none" stroke="var(--protlys-cup-green)" strokeWidth="3" className="protlys-cup-wave" /> : null}
      </g>
      <path d={glassPath} fill="none" stroke="var(--protlys-text)" strokeWidth="4" strokeLinejoin="round" />
      <text x="44" y="61" textAnchor="middle" fontFamily="Arial,sans-serif" fontSize="43" fontWeight="900" fill="var(--protlys-text)">P</text>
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
