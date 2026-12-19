'use client';

import { useEffect, useState } from 'react';
import { ProtlysLoader } from '@/app/calculator/ProtlysLoader';

export default function LoadingScreen({ label = 'Starting up' } = {}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return <main className="protlys-loading-screen" aria-hidden="true" />;
  return <ProtlysLoader variant="full" label={label} />;
}
