import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

// A little tap you can feel on every button press: the iPhone's haptic
// engine in the app, a short vibration on phones whose browser allows it.
// (The pressed look is in App.css: buttons sink a little when pressed.)
const native = Capacitor.isNativePlatform();
let last = 0;
function tap() {
  const now = Date.now();
  if (now - last < 40) return;
  last = now;
  if (native) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  else if (navigator.vibrate) navigator.vibrate(8);
}
// On a real tap only: 'click' comes after the finger lifts and not after a
// scroll or a drag, so touching the screen or scrolling doesn't buzz.
export function startHaptics() {
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element && e.target.closest('button, [role="button"], a, input[type="checkbox"], select');
      if (el && !el.disabled) tap();
    },
    { passive: true, capture: true },
  );
}
