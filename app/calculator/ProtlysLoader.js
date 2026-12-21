'use client';

import { forwardRef, memo, useEffect, useImperativeHandle, useState } from 'react';

// Pixel-exact glass layers extracted from the official Protlys logo during the asset workflow.
const Cup = memo(function Cup({ progress = null, size = 76, className = '' }) {
  const level = progress == null ? null : Math.max(0, Math.min(100, Number(progress) || 0));
  const fillStyle = level == null ? undefined : { clipPath: `inset(${100 - level}% 0 0 0)` };
  return (
    <span className={'protlys-cup-art ' + className} style={{ width: size, height: size * 1.32 }} role="img" aria-label="Protlys glass">
      <img className={'protlys-cup-fill' + (level == null ? ' is-animated' : '')} src="/protlys-glass-fill.png" alt="" draggable="false" style={fillStyle} />
      <img className="protlys-cup-outline" src="/protlys-glass-outline.png" alt="" draggable="false" />
    </span>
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
