import { useRef, useState } from 'react';
import { NumPad } from './gameKit.jsx';
import { trySecretCode } from './secretUnlock.js';

// The lock picture on "Games are locked". A plain tap does nothing; holding
// it for 2 seconds opens a plain code pad (no hint of what it's for). A wrong
// code just closes it.
export function SecretLock({ children }) {
  const timer = useRef(null);
  const [pad, setPad] = useState(false);
  const [value, setValue] = useState('');
  const start = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPad(true), 2000);
  };
  const stop = () => clearTimeout(timer.current);
  const close = () => {
    setPad(false);
    setValue('');
  };
  const change = (v) => {
    setValue(v);
    if (v.length === 4) {
      trySecretCode(v);
      setTimeout(close, 150);
    }
  };
  return (
    <>
      <span
        className="gl-lock-hold"
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        {children}
      </span>
      {pad && (
        <div className="sl-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="sl-card">
            <div className="sl-dots" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={i < value.length ? 'sl-dot sl-dot-on' : 'sl-dot'} />
              ))}
            </div>
            <NumPad value={value} onChange={change} onSubmit={close} max={4} raw hideShow okBelow />
            <button type="button" className="sl-cancel" onClick={close}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
