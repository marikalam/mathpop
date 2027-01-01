import { Capacitor, registerPlugin } from '@capacitor/core';

// Asking families for an App Store rating. On the iPhone app, Apple's own
// star box shows right in MathPop (ViewController.swift); Apple decides if it
// really appears (at most three times a year per person). Elsewhere, and
// when it was asked recently, the App Store's "Write a review" page opens.
// Only about this phone, so it stays on the device.
const RateApp = Capacitor.getPlatform() === 'ios' ? registerPlugin('RateApp') : null;
export const REVIEW_URL = 'https://apps.apple.com/app/id6819345004?action=write-review';
const KEY = 'mathpop-rating-v1';
const DAY = 86400000;
const WAIT = 120 * DAY; // between two asks of our own
const DAYS_FIRST = 5; // days MathPop was used before the first ask

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function write(v) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* full: ask again another time */
  }
}

// Called when MathPop opens: remembers the days it was used (the last few).
export function noteDayUsed() {
  const s = read();
  const today = new Date().toISOString().slice(0, 10);
  const days = s.days || [];
  if (!days.includes(today)) write({ ...s, days: [...days, today].slice(-DAYS_FIRST) });
}

const due = (s) => (s.days || []).length >= DAYS_FIRST && Date.now() - (s.asked || 0) > WAIT;

function ask() {
  write({ ...read(), asked: Date.now() });
  return RateApp.ask().catch(() => {});
}

// At a happy moment with a grown-up there: asks, if MathPop has been used on
// a few days and we haven't asked in months.
export function rateSoon(delay = 1200) {
  if (!RateApp || !due(read())) return;
  setTimeout(ask, delay);
}

// The "Rate MathPop" button: the star box if it can show, else the App
// Store page (openPage opens a link outside the app).
export function rateNow(openPage) {
  if (RateApp && Date.now() - (read().asked || 0) > WAIT) return ask();
  openPage(REVIEW_URL);
}
