import { useEffect, useRef, useState } from 'react';
import { refreshNow } from './dailySync.js';

// Pull to refresh: at the top of the screen, drag down with a finger and
// let go to get the newest from the family account (sheets, stickers,
// Pip's Closet, players) right away, like other apps.
const PULL = 70; // how far to pull (after the drag is eased) to refresh

export default function PullRefresh({ scroller, on }) {
  const [pull, setPull] = useState(0);
  const [state, setState] = useState('idle'); // idle | pulling | syncing | done
  const start = useRef(null);
  const pullRef = useRef(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !on) return undefined;
    const down = (e) => {
      if (state === 'syncing' || el.scrollTop > 0 || e.touches.length !== 1) return;
      start.current = { y: e.touches[0].clientY, x: e.touches[0].clientX };
    };
    const move = (e) => {
      if (!start.current) return;
      const dy = e.touches[0].clientY - start.current.y;
      const dx = Math.abs(e.touches[0].clientX - start.current.x);
      if (dy <= 0 || dx > dy || el.scrollTop > 0) {
        if (pullRef.current) {
          pullRef.current = 0;
          setPull(0);
          setState('idle');
        }
        if (dy < 0 || dx > dy) start.current = null;
        return;
      }
      const eased = Math.min(110, dy * 0.5);
      pullRef.current = eased;
      setPull(eased);
      setState('pulling');
      if (e.cancelable) e.preventDefault();
    };
    const up = async () => {
      if (!start.current) return;
      start.current = null;
      const far = pullRef.current >= PULL;
      pullRef.current = 0;
      if (!far) {
        setPull(0);
        setState('idle');
        return;
      }
      setPull(PULL);
      setState('syncing');
      try {
        await Promise.race([refreshNow(), new Promise((r) => setTimeout(r, 8000))]);
      } catch {
        /* offline: shows done anyway; it syncs when the internet's back */
      }
      setState('done');
      setTimeout(() => {
        setPull(0);
        setState('idle');
      }, 700);
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', up);
    el.addEventListener('touchcancel', up);
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', up);
    };
  }, [scroller, on, state]);

  if (!pull && state === 'idle') return null;
  const ready = pull >= PULL;
  const text =
    state === 'syncing' ? 'Syncing…' : state === 'done' ? 'Up to date!' : ready ? 'Let go to sync' : 'Pull down to sync';
  return (
    <div className="ptr" style={{ height: pull }} aria-live="polite">
      <span className={`ptr-icon${state === 'syncing' ? ' ptr-spin' : ''}${ready && state === 'pulling' ? ' ptr-ready' : ''}`} aria-hidden="true">
        {state === 'done' ? '✓' : '↻'}
      </span>
      <span>{text}</span>
    </div>
  );
}
