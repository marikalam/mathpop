import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { loadFamilyPlus, loadPlusStart, verifyPlusPurchase } from './cloud.js';

// MathPop Plus: all of MathPop, every day (and the grown-ups' extras: the
// full progress report and assigning practice) for the whole family.
// MathPop only: PitchPop is paid for separately (its own PitchPop Family).
// Without it, kids get one free round a day. Who has it:
//   - everyone, until the day Plus starts is set (supabase/plus_setup.sql);
//   - founding families, free for good: anyone using MathPop before that
//     day - this device had MathPop before it, or (iPhone) the app was
//     first downloaded before it, or the family account was made before it;
//   - new families for 7 days from the first time MathPop opens on the
//     device (the free trial: no account, no payment details); making a
//     family account afterwards gives 7 days from the account's day;
//   - families who subscribe in the MathPop iPhone app: the
//     purchase is checked with Apple (verify-plus) and saved to the family
//     account, so every device and both apps have it.
// TestFlight and App Review (Apple's sandbox) act as if Plus had started
// today when no start day is set yet, so a fresh install is a new family
// (trial, free round, subscribing can be tried) while a device that
// already had MathPop is still a founding family.
export const PLUS_PRODUCTS = ['com.marikalam.mathpop.plus.monthly', 'com.marikalam.mathpop.plus.yearly'];
const IS_NATIVE = Capacitor.isNativePlatform();
const FIRST_SEEN_KEY = 'mathpop-first-seen-v1';
const STATUS_KEY = 'mathpop-plus-status-v1';
const START_KEY = 'mathpop-plus-start-v1';
const FREE_ROUND_KEY = 'mathpop-free-round-v1';
export const TRIAL_DAYS = 7;
// From this day, new families get Apple's 7-day free trial when they
// subscribe (App Store, payment details up front) instead of the app's own
// 7 days without payment. Families who started before keep their week.
const APPLE_TRIAL_FROM = '2026-12-19';

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

// The day MathPop was first used on this device. A device that already
// had MathPop (progress, rounds or players) before this version counts
// from long ago.
(function rememberFirstSeen() {
  if (read(FIRST_SEEN_KEY)) return;
  let before = false;
  try {
    before = ['mathpop-progress-v3', 'mathpop-progress-v2', 'mathpop-round-log-v1', 'mathpop-account-players-v1', 'mathpop-stats-installed-v1'].some((k) =>
      localStorage.getItem(k),
    );
  } catch {
    /* ignore */
  }
  write(FIRST_SEEN_KEY, before ? '2000-01-01' : today());
})();

// The last known answer, for an instant (and offline) start.
export function cachedPlus() {
  return read(STATUS_KEY) || { plus: true, why: 'early' };
}

let appTransactionPromise = null;
function appTransaction() {
  if (!IS_NATIVE) return Promise.resolve(null);
  if (!appTransactionPromise) {
    appTransactionPromise = NativePurchases.getAppTransaction()
      .then((r) => r.appTransaction)
      .catch(() => null);
  }
  return appTransactionPromise;
}

// This device's own App Store subscription (iPhone), if any.
async function deviceSubscription() {
  if (!IS_NATIVE) return null;
  try {
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.SUBS, onlyCurrentEntitlements: true });
    return purchases.find((p) => PLUS_PRODUCTS.includes(p.productIdentifier) && p.isActive !== false) || null;
  } catch {
    return null;
  }
}

// Works out whether this family has Plus: { plus, why, paidUntil,
// trialEnds }. `why` is 'early' (Plus hasn't started), 'founder', 'gift'
// (given free by the owner, plus_gifts), 'paid',
// 'trial' or null (then trialOver says whether the trial was had).
export async function refreshPlus(user) {
  const remote = await loadPlusStart();
  const plusStarts = remote ? remote.plusStarts : read(START_KEY);
  if (remote) write(START_KEY, plusStarts);
  const app = await appTransaction();
  const testing = IS_NATIVE && app && app.environment && app.environment !== 'Production';
  let status;
  const start = plusStarts || (testing ? today() : null);
  if (!start) {
    status = { plus: true, why: 'early' };
  } else {
    const firstSeen = read(FIRST_SEEN_KEY) || today();
    const family = user ? await loadFamilyPlus() : null;
    const sub = await deviceSubscription();
    // Keep the family account up to date with this device's subscription
    // (renewals included).
    if (sub?.jwsRepresentation && user) verifyPlusPurchase(sub.jwsRepresentation);
    const paidUntil = family?.paidUntil && new Date(family.paidUntil) > new Date() ? family.paidUntil : sub?.expirationDate || null;
    // The App Store's first-download day only counts from the real App
    // Store: on Apple's test devices (App Review, TestFlight) it's a made-up
    // old date, which made App Review a founding family who never saw
    // the subscription.
    // App Review also updates an older install of MathPop on its iPads,
    // so on Apple's test devices this device's history doesn't make a
    // founding family either: only a founding family account does. The
    // reviewer gets the free trial, with the subscriptions to buy.
    const realDownload = !testing && app?.environment === 'Production' && app?.originalPurchaseDate;
    const founder = Boolean((!testing && firstSeen < start) || (realDownload && app.originalPurchaseDate.slice(0, 10) < start) || family?.founder);
    // The 7-day free trial starts the first time MathPop opens on this
    // device, no account or email needed, so kids can play everything
    // straight away. Making a family account (signed in) starts it from
    // the account's day instead, so a grown-up who signs up after the
    // device's week gets a fresh week.
    const trialStart = family?.accountCreated
      ? new Date(family.accountCreated)
      : new Date(`${testing && firstSeen < today() ? today() : firstSeen}T00:00:00`);
    const appTrial = trialStart.toISOString().slice(0, 10) < APPLE_TRIAL_FROM;
    const trialEnds = appTrial ? new Date(trialStart.getTime() + TRIAL_DAYS * 86400000).toISOString() : null;
    const previous = read(STATUS_KEY);
    if (founder) status = { plus: true, why: 'founder' };
    else if (family?.gift) status = { plus: true, why: 'gift' };
    else if (paidUntil || sub) {
      status = { plus: true, why: 'paid', paidUntil };
      // Apple's free week, still set to carry on into the subscription:
      // when it ends (for the reminder two days before).
      if (sub?.isTrialPeriod && sub.willCancel !== true && sub.expirationDate) status.appleTrialEnds = sub.expirationDate;
    }
    else if (trialEnds && new Date(trialEnds) > new Date()) status = { plus: true, why: 'trial', trialEnds };
    // Signed in but offline: keep what it was, while that still holds.
    else if (user && !family && previous?.plus && !(previous.trialEnds && new Date(previous.trialEnds) <= new Date())) status = previous;
    else status = { plus: false, why: null, trialOver: Boolean(trialEnds) };
  }
  write(STATUS_KEY, status);
  return status;
}

// Without Plus, each day on this device: one math sheet, one game, one round.
const FREE_GAME_KEY = 'mathpop-free-game-v1';
// Without Plus: one free game and one free round a day, for each child
// (an older copy kept one day for the whole device: that counts for all).
const usedToday = (key, playerId) => {
  const v = read(key);
  return v === today() || (v && typeof v === 'object' && v[playerId] === today());
};
const markToday = (key, playerId) => {
  const v = read(key);
  write(key, { ...(v && typeof v === 'object' ? v : {}), [playerId]: today() });
};
export function freeGameLeft(playerId) {
  return !usedToday(FREE_GAME_KEY, playerId);
}
export function spendFreeGame(playerId) {
  markToday(FREE_GAME_KEY, playerId);
}
// Without Plus: one visit to Pip's Island a day, for each child.
const FREE_ISLAND_KEY = 'mathpop-free-island-v1';
export function freeIslandLeft(playerId) {
  return (read(FREE_ISLAND_KEY) || {})[playerId] !== today();
}
export function spendFreeIsland(playerId) {
  write(FREE_ISLAND_KEY, { ...(read(FREE_ISLAND_KEY) || {}), [playerId]: today() });
}
// Apple's free trial on a product, if this Apple ID can still have it.
export function trialOffer(product) {
  const p = product?.introductoryPrice;
  if (!p || product.introEligibility === 1) return null;
  return { days: 7 };
}

// Without Plus: one free round a day, on this device.
export function freeRoundLeft(playerId) {
  return !usedToday(FREE_ROUND_KEY, playerId);
}

export function spendFreeRound(playerId) {
  markToday(FREE_ROUND_KEY, playerId);
}

// Whole days left in the free trial (1 on its last day).
export function trialDaysLeft(status) {
  if (status?.why !== 'trial' || !status.trialEnds) return 0;
  return Math.max(1, Math.ceil((new Date(status.trialEnds) - Date.now()) / 86400000));
}

// The subscriptions as the App Store sells them here (localized prices).
export async function plusProducts() {
  if (!IS_NATIVE) return [];
  try {
    const { products } = await NativePurchases.getProducts({ productIdentifiers: PLUS_PRODUCTS, productType: PURCHASE_TYPE.SUBS });
    return PLUS_PRODUCTS.map((id) => products.find((p) => p.identifier === id)).filter(Boolean);
  } catch {
    return [];
  }
}

// Buys Plus: tagged with the family account (so it reaches every device
// with MathPop), then checked with Apple and saved to the account.
export async function buyPlus(productId, user) {
  const purchase = await NativePurchases.purchaseProduct({
    productIdentifier: productId,
    productType: PURCHASE_TYPE.SUBS,
    ...(user ? { appAccountToken: user.id } : {}),
  });
  if (user && purchase?.jwsRepresentation) await verifyPlusPurchase(purchase.jwsRepresentation);
  return refreshPlus(user);
}

export async function restorePlus(user) {
  try {
    await NativePurchases.restorePurchases();
  } catch {
    /* nothing to restore */
  }
  return refreshPlus(user);
}

export function manageSubscription() {
  return NativePurchases.manageSubscriptions().catch(() => {});
}
