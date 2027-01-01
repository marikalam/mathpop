import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

// Apple's free week of MathPop Plus: a reminder two days before it ends,
// so the first charge is never a surprise. It's a notification on this
// phone (the one the free week was started on), at 6 pm two days before.
// Nothing leaves the device.
const ID = 4102;
const KEY = 'mathpop-trial-reminder-v1';
const DAY = 86400000;

export const weekdayName = (iso) => new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });

// Days left in the free week (1 on its last day), or 0 when not in one.
export function freeWeekDaysLeft(status) {
  const ends = status?.appleTrialEnds;
  if (!ends) return 0;
  const ms = new Date(ends) - Date.now();
  return ms > 0 ? Math.ceil(ms / DAY) : 0;
}

// Sets the reminder for a free week that ends at `endsIso`. `ask`: may ask
// for permission to send notifications (right after starting the free
// week, when the grown-up knows why). Resolves to true when it's set.
export async function remindBeforeTrialEnds(endsIso, ask = false) {
  if (!Capacitor.isNativePlatform() || !endsIso) return false;
  try {
    if (localStorage.getItem(KEY) === endsIso) return true;
    const at = new Date(new Date(endsIso).getTime() - 2 * DAY);
    at.setHours(18, 0, 0, 0);
    // Too late for "two days before": the home page note still shows.
    if (at.getTime() < Date.now() + 10 * 60000) return false;
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted' && ask) perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    await LocalNotifications.cancel({ notifications: [{ id: ID }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: ID,
          title: 'MathPop Plus',
          body: `Your free week ends on ${weekdayName(endsIso)}, and then your subscription starts. Tap to see what your kids did this week. You can cancel any time in Settings.`,
          schedule: { at, allowWhileIdle: true },
        },
      ],
    });
    localStorage.setItem(KEY, endsIso);
    return true;
  } catch {
    return false;
  }
}

// No free week any more (subscribed, or turned off): no reminder.
export async function cancelTrialReminder() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (!localStorage.getItem(KEY)) return;
    localStorage.removeItem(KEY);
    await LocalNotifications.cancel({ notifications: [{ id: ID }] });
  } catch {
    /* nothing set */
  }
}
