'use client';

import { useEffect, useRef, useState } from 'react';

const TRIGGER_DISTANCE = 78;

export default function PullToRefresh() {
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const distanceRef = useRef(0);

  useEffect(() => {
    const begin = (event: TouchEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const insideOverlay = Boolean(target?.closest('.modal'));
      startY.current = !insideOverlay && window.scrollY <= 0 && event.touches.length === 1 ? event.touches[0].clientY : null;
    };
    const move = (event: TouchEvent) => {
      if (startY.current === null || window.scrollY > 0) return;
      const delta = event.touches[0].clientY - startY.current;
      if (delta <= 0) {
        distanceRef.current = 0;
        setDistance(0);
        return;
      }
      event.preventDefault();
      const eased = Math.min(100, delta * 0.48);
      distanceRef.current = eased;
      setDistance(eased);
    };
    const end = () => {
      if (startY.current === null) return;
      startY.current = null;
      if (distanceRef.current >= TRIGGER_DISTANCE) {
        setRefreshing(true);
        setDistance(64);
        window.setTimeout(() => window.location.reload(), 180);
      } else {
        distanceRef.current = 0;
        setDistance(0);
      }
    };

    window.addEventListener('touchstart', begin, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end, { passive: true });
    window.addEventListener('touchcancel', end, { passive: true });
    return () => {
      window.removeEventListener('touchstart', begin);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, []);

  const visible = distance > 0 || refreshing;
  return <div className={`pull-refresh ${visible ? 'visible' : ''} ${refreshing ? 'refreshing' : ''}`} style={{ transform: `translate(-50%, ${Math.min(distance, 92) - 54}px)` }} role="status" aria-live="polite"><span className="pull-refresh-icon" aria-hidden="true">↻</span><b>{refreshing ? 'Обновляем…' : distance >= TRIGGER_DISTANCE ? 'Отпустите, чтобы обновить' : 'Потяните вниз для обновления'}</b></div>;
}
