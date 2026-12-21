'use client';
import { useEffect, useRef, useState } from 'react';
export default function BuildStamp() {
  const [build, setBuild] = useState('loading');
  const pressTimer = useRef(null);
  useEffect(() => {
    const value = document.body?.dataset?.buildId || window.__PROTLYS_BUILD_ID__ || 'unknown';
    setBuild(value === 'local' ? 'local' : value.slice(0, 8));
  }, []);
  const clearPress = () => {
    if (pressTimer.current) { window.clearTimeout(pressTimer.current); pressTimer.current = null; }
  };
  const startPress = () => {
    clearPress();
    pressTimer.current = window.setTimeout(() => window.ProtlysNative?.openStepDebug?.(), 750);
  };
  const openDebug = () => window.ProtlysNative?.openStepDebug?.();
  return <div aria-label="Application build" title="Long press for step diagnostics" role="button" tabIndex={0}
    onPointerDown={startPress} onPointerUp={clearPress} onPointerCancel={clearPress} onPointerLeave={clearPress}
    onContextMenu={event => event.preventDefault()}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDebug(); } }}
    style={{ fontSize: 10, lineHeight: 1.4, color: 'var(--ink-45)', margin: 0, padding: '2px 8px', textAlign: 'center', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', touchAction: 'pan-y', userSelect: 'none' }}>
    Hub build {build}
  </div>;
}
