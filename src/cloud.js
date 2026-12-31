import { Capacitor } from '@capacitor/core';
import { phoneArea } from './area.js';
import { phoneDevice } from './device.js';
import { createClient } from '@supabase/supabase-js';
import { viewAs, viewFetch } from './viewAs.js';
import { DEFAULT_GRADE } from './grades.js';

// Publishable (client-side) key - safe to ship in the browser. Row-level
// security on mathpop_profiles limits each family account to its own rows.
const SUPABASE_URL = 'https://wtjhceycjiowvdpfwkjj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_hcaechWMVkIchjiS_BGQjg_E8N1XHA1';

// Viewing the app as another family (viewAs.js): nothing is saved.
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, viewAs ? { global: { fetch: viewFetch } } : undefined);

// MathPop works without internet (airplane mode, no Wi-Fi). A signed-in
// family stays signed in: the account last used on this device is
// remembered, its players are cached (App.jsx), and changes to players
// made offline wait here (PENDING_KEY) until the account can be reached
// again (flushPendingCloud, run before every load and when the internet
// comes back). It's the same family account as PitchPop (same Supabase
// project, same email and password); Math Pop's players are kept in their
// own table, mathpop_profiles (supabase/mathpop_profiles.sql), each with
// the grade they play at.
const ACCOUNT_KEY = 'mathpop-account-user-v1';
const PENDING_KEY = 'mathpop-pending-cloud-v1';

// Whether an error (or the phone) means "no internet" rather than a real
// problem with the request.
export function isOffline(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (!err) return false;
  return (
    err.name === 'AuthRetryableFetchError' ||
    err.status === 0 ||
    err instanceof TypeError ||
    /failed to fetch|network|load failed|internet/i.test(err.message || '')
  );
}

const OFFLINE_MESSAGE = 'You’re offline. Connect to the internet and try again.';

function rememberUser(user) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ id: user.id, email: user.email }));
  } catch {
    /* ignore */
  }
}

function forgetUser() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

// The account last signed in on this device, shown right away when the
// app opens (it's checked with the server after).
export function rememberedAccount() {
  return rememberedUser();
}

function rememberedUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNT_KEY));
    return saved?.id ? saved : null;
  } catch {
    return null;
  }
}

// The signed-in user from the session saved on this device (no network
// needed unless it has to be refreshed).
async function sessionUser() {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user || rememberedUser();
  } catch {
    return rememberedUser();
  }
}

// The signed-in user, checked with the server when online. Offline, the
// account last signed in on this device.
export async function getUser() {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (data?.user) {
      rememberUser(data.user);
      return data.user;
    }
    return error && isOffline(error) ? rememberedUser() : null;
  } catch (err) {
    return isOffline(err) ? rememberedUser() : null;
  }
}

// Where links in MathPop's emails (confirm sign-up, reset password) lead.
// Inside the iOS app the page's own origin (capacitor://localhost) can't be
// opened from an email, so the link goes to the website marked
// ?from=app, which hands the sign-in back to the app (appLink.js).
// Supabase only follows URLs on its Redirect URLs list (Authentication ->
// URL Configuration, which needs https://marikalam.github.io/apps/mathpop/**);
// anything else falls back to the Site URL.
const WEB_APP_URL = 'https://marikalam.github.io/apps/mathpop/';

function emailLinkUrl() {
  return Capacitor.isNativePlatform() ? `${WEB_APP_URL}?from=app` : `${window.location.origin}${import.meta.env.BASE_URL}`;
}

// Signs in with the details from an email link handed to the app (see
// appLink.js). Returns the user, or null if the link was used up or expired.
export async function signInFromLink(accessToken, refreshToken) {
  try {
    const { data, error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) throw error;
    rememberUser(data.user);
    return data.user;
  } catch (err) {
    console.error('Could not sign in from the email link', err);
    return null;
  }
}

function friendlyError(error) {
  return isOffline(error) ? new Error(OFFLINE_MESSAGE) : error;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password }).catch((err) => ({ error: err }));
  if (error) throw friendlyError(error);
  rememberUser(data.user);
  return data.user;
}

// The answer to "How did you hear about us?" for a family who signed up
// without one (HeardCard.jsx). True when saved.
export async function saveHeard(heard) {
  try {
    const { error } = await supabase.auth.updateUser({ data: { heard: String(heard).slice(0, 80) } });
    return !error;
  } catch {
    return false;
  }
}

export async function signUp(email, password, { firstName = '', lastName = '', heard = '' } = {}) {
  // Without emailRedirectTo, the confirmation link goes to the project's
  // Site URL setting instead of back to MathPop.
  const { data, error } = await supabase.auth
    .signUp({
      email,
      password,
      // app: 'mathpop' tells MathPop's sign-ups apart from PitchPop's
      // (same sign-in) in MathPop stats.
      options: { emailRedirectTo: emailLinkUrl(), data: { app: 'mathpop', first_name: firstName, last_name: lastName, ...(heard ? { heard: heard.slice(0, 80) } : {}) } },
    })
    .catch((err) => ({ error: err }));
  if (error) throw friendlyError(error);
  if (data.session) rememberUser(data.user);
  // With email confirmation on, Supabase returns a user but no session -
  // both for a new email (until it's confirmed) and for one that already
  // has an account (so sign-up can't be used to find out which emails are
  // registered). Only a session means someone is actually signed in.
  return data.session ? data.user : null;
}

// Signs out on this device at once, even offline: the saved sign-in is
// cleared directly (the Supabase client can be busy retrying the server
// for a while without internet). Telling the server finishes in the
// background when it can.
const SESSION_STORAGE_KEY = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

export async function signOut() {
  try {
    localStorage.removeItem(OWNER_DEVICE_KEY);
  } catch {
    /* private mode */
  }
  forgetUser();
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  supabase.auth.signOut().catch(() => supabase.auth.signOut({ scope: 'local' }).catch(() => {}));
}

// Sends an email with a link back to this app; Supabase appends a recovery
// token to the URL, which onAuthEvent() below picks up as a
// PASSWORD_RECOVERY event so the app can show the "set a new password" form.
export async function requestPasswordReset(email) {
  const { error } = await supabase.auth
    .resetPasswordForEmail(email, { redirectTo: emailLinkUrl() })
    .catch((err) => ({ error: err }));
  if (error) throw friendlyError(error);
}

// Only works while the special recovery session from the emailed link (or
// an already-signed-in session) is active.
export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword }).catch((err) => ({ error: err }));
  if (error) throw friendlyError(error);
}

// Permanently deletes the signed-in account and its saved players, in
// MathPop and PitchPop (the database side is supabase/mathpop_profiles.sql). Players saved on this
// device stay, so the family can keep playing signed out.
export async function deleteAccount() {
  // rpc() returns a query builder: awaitable, but with no .catch() of its own.
  let error;
  try {
    ({ error } = await supabase.rpc('delete_my_account'));
  } catch (err) {
    error = err;
  }
  if (error) throw friendlyError(error);
  forgetUser();
  // The account no longer exists, so only clear this device's session.
  await supabase.auth.signOut({ scope: 'local' });
}

export function onAuthEvent(callback) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => callback(event, session));
  return () => subscription.unsubscribe();
}

// Players changed while offline, waiting to be sent: { upserts: {id:
// player}, deletes: [id] }.
function loadPending() {
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_KEY));
    return { upserts: saved?.upserts || {}, deletes: saved?.deletes || [] };
  } catch {
    return { upserts: {}, deletes: [] };
  }
}

function savePending(pending) {
  try {
    if (!Object.keys(pending.upserts).length && !pending.deletes.length) localStorage.removeItem(PENDING_KEY);
    else localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    /* ignore */
  }
}

// Each returns false only when it couldn't reach the account (to try
// again later); other errors are logged and not retried.
async function upsertProfile(user, profile) {
  try {
    const { error } = await supabase
      .from('mathpop_profiles')
      .upsert(
        { owner_id: user.id, profile_key: profile.id, name: profile.name, grade: profile.grade },
        { onConflict: 'owner_id,profile_key' },
      );
    if (error) {
      if (isOffline(error)) return false;
      console.error('Could not save MathPop player', error);
    }
    return true;
  } catch (err) {
    if (isOffline(err)) return false;
    console.error('Could not reach MathPop storage', err);
    return true;
  }
}

async function removeProfile(user, profileId) {
  try {
    const { error } = await supabase
      .from('mathpop_profiles')
      .delete()
      .eq('owner_id', user.id)
      .eq('profile_key', profileId);
    if (error) {
      if (isOffline(error)) return false;
      console.error('Could not delete MathPop player', error);
    }
    return true;
  } catch (err) {
    if (isOffline(err)) return false;
    console.error('Could not reach MathPop storage', err);
    return true;
  }
}

// Sends the players changed while offline. Returns true when nothing is
// left waiting.
export async function flushPendingCloud() {
  const pending = loadPending();
  if (!Object.keys(pending.upserts).length && !pending.deletes.length) return true;
  const user = await sessionUser();
  if (!user) return false;
  for (const id of Object.keys(pending.upserts)) {
    if (await upsertProfile(user, pending.upserts[id])) delete pending.upserts[id];
  }
  const stillDeleting = [];
  for (const id of pending.deletes) {
    if (!(await removeProfile(user, id))) stillDeleting.push(id);
  }
  pending.deletes = stillDeleting;
  savePending(pending);
  return !Object.keys(pending.upserts).length && !pending.deletes.length;
}

// Returns null when signed out or unreachable, so callers keep the
// players cached on this device.
export async function loadCloudProfiles() {
  if (!(await sessionUser())) return null;
  // Changes made offline go up first, so they aren't overwritten.
  if (!(await flushPendingCloud())) return null;
  try {
    const { data, error } = await supabase
      .from('mathpop_profiles')
      .select('profile_key, name, grade')
      .order('created_at');
    if (error) {
      if (!isOffline(error)) console.error('Could not load MathPop players', error);
      return null;
    }
    return data
      .filter((row) => row.profile_key && row.name)
      .map((row) => ({ id: row.profile_key, name: row.name, grade: row.grade || DEFAULT_GRADE }));
  } catch (err) {
    if (!isOffline(err)) console.error('Could not reach MathPop storage', err);
    return null;
  }
}

// Saved now if the account can be reached, otherwise when it can again.
export async function saveCloudProfile(profile) {
  const user = await sessionUser();
  if (!user) return;
  const done = await upsertProfile(user, profile);
  const pending = loadPending();
  if (done) delete pending.upserts[profile.id];
  else {
    pending.upserts[profile.id] = profile;
    pending.deletes = pending.deletes.filter((id) => id !== profile.id);
  }
  savePending(pending);
}

export async function deleteCloudProfile(profileId) {
  const user = await sessionUser();
  if (!user) return;
  const done = await removeProfile(user, profileId);
  const pending = loadPending();
  delete pending.upserts[profileId];
  if (!done && !pending.deletes.includes(profileId)) pending.deletes.push(profileId);
  savePending(pending);
}

// Sends a player's stickers and gets back the family account's combined
// list (supabase/mathpop_stickers.sql). null when it can't (offline, or
// the database hasn't been set up for stickers yet): they stay on this
// phone until it can.
export async function mergeCloudStickers(profileId, stickers) {
  try {
    const { data, error } = await supabase.rpc('merge_mathpop_stickers', {
      p_profile_key: profileId,
      p_stickers: stickers,
    });
    return error ? null : data;
  } catch {
    return null;
  }
}

// Daily Math (dailyMath.js) for a family player: sends this phone's sheets
// and settings, gets back every phone's together
// (merge_mathpop_daily: the server keeps the union). Null when offline.
export async function mergeCloudDaily(profileId, daily) {
  try {
    const { data, error } = await supabase.rpc('merge_mathpop_daily', { p_profile_key: profileId, p_daily: daily });
    return error ? null : data;
  } catch {
    return null;
  }
}

// Pip's Closet (pipCloset.js) for the family account's players: what Pip
// is wearing and what's been tried on, kept on each player's row so every
// phone signed in to the family shows the same Pip. Null when offline.
// Everything else each player does (familySync.js): { [profileKey]: { store: { v, at } } }.
export async function loadCloudExtras() {
  if (!(await sessionUser())) return null;
  try {
    const { data, error } = await supabase.from('mathpop_profiles').select('profile_key, extra');
    if (error) return null;
    return Object.fromEntries(data.map((r) => [r.profile_key, r.extra || {}]));
  } catch {
    return null;
  }
}
// The server keeps, for each store, whichever copy is newer.
export async function mergeCloudExtras(profileId, extra) {
  if (!(await sessionUser())) return false;
  try {
    const { error } = await supabase.rpc('merge_mathpop_extra', { p_profile_key: profileId, p_extra: extra });
    return !error;
  } catch {
    return false;
  }
}

export async function loadCloudClosets() {
  if (!(await sessionUser())) return null;
  try {
    const { data, error } = await supabase.from('mathpop_profiles').select('profile_key, pip_closet');
    if (error) return null;
    return Object.fromEntries(data.filter((r) => r.pip_closet).map((r) => [r.profile_key, r.pip_closet]));
  } catch {
    return null;
  }
}

export async function saveCloudCloset(profileId, closet) {
  const user = await sessionUser();
  if (!user) return false;
  try {
    const { error } = await supabase
      .from('mathpop_profiles')
      .update({ pip_closet: closet })
      .eq('owner_id', user.id)
      .eq('profile_key', profileId);
    return !error;
  } catch {
    return false;
  }
}

// MathPop's own anonymous usage stats (supabase/mathpop_stats.sql, sent
// by stats.js). Never throws: stats must not get in the way of playing.
// 'sent'; 'refused' (the server turned the events away for what's in them,
// so sending them again won't help); or 'offline' (try again later).
// One anonymous tap on the home page (supabase home_taps): which game or
// tool, for the owner's "Most tapped" list. Nothing else is sent.
export async function sendHomeTap(tap) {
  try {
    await supabase.from('home_taps').insert(tap);
  } catch {
    /* not counted */
  }
}

export async function sendStatEvents(events) {
  try {
    const { error } = await supabase.from('mathpop_events').insert(events);
    if (!error) return 'sent';
    // Postgres data errors (22..., 23...) and PostgREST request errors.
    return /^(22|23|PGRST1)/.test(error.code || '') ? 'refused' : 'offline';
  } catch {
    return 'offline';
  }
}

// Whether the signed-in account may see the stats, and the stats
// themselves (added up on the server; null if not allowed or offline).
// The owner check, for the owner-only tools (stats, gifts, play time):
// true or false, or null when it can't be checked (offline). The answer is
// kept on the device so the tools still work offline (cleared on sign out).
export const OWNER_DEVICE_KEY = 'mathpop-owner-device-v1';
export async function ownerStatus() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const { data, error } = await supabase.rpc('mathpop_can_view_stats');
    if (error) return null;
    return data === true;
  } catch {
    return null;
  }
}
export async function canViewStats() {
  try {
    const { data, error } = await supabase.rpc('mathpop_can_view_stats');
    return !error && data === true;
  } catch {
    return false;
  }
}

export async function loadStats(days) {
  try {
    const { data, error } = await supabase.rpc('mathpop_stats', { days });
    return error ? null : data;
  } catch {
    return null;
  }
}

// Apple's App Store numbers for MathPop (supabase/mathpop_store_stats.sql,
// saved each day by the App Store downloads workflow): downloads,
// impressions, page views and countries. Null if not allowed or offline.
export async function loadStoreStats(days) {
  try {
    const { data, error } = await supabase.rpc('mathpop_store_stats', { days });
    return error ? null : data;
  } catch {
    return null;
  }
}

// MathPop's family accounts, newest first, with their emails (only for
// the stats viewers; null if not allowed or offline).
export async function loadSignups(days) {
  try {
    const { data, error } = await supabase.rpc('mathpop_signups', { days });
    return error ? null : data;
  } catch {
    return null;
  }
}

// MathPop Plus (supabase/plus_setup.sql): the day Plus starts (null until
// it's set: everyone has everything), what the signed-in family has, and
// sending an App Store purchase to be checked (the verify-plus function).
// Each returns null when it can't reach the account (offline).
export async function loadPlusStart() {
  try {
    const { data, error } = await supabase.from('plus_config').select('plus_starts').eq('id', 1).maybeSingle();
    return error ? null : { plusStarts: data?.plus_starts ?? null };
  } catch {
    return null;
  }
}

// For the owner (stats viewers): every family account with its free
// Plus gifts, and giving or taking one back (supabase/plus_gifts.sql).
export async function loadFamilyAccounts() {
  try {
    const { data, error } = await supabase.rpc('owner_family_accounts');
    return error ? null : data;
  } catch {
    return null;
  }
}
export async function setPlusGift(target, app, give) {
  try {
    const { error } = await supabase.rpc('owner_set_gift', { target, for_app: app, give });
    return !error;
  } catch {
    return false;
  }
}

export async function loadFamilyPlus() {
  try {
    const { data, error } = await supabase.rpc('my_plus');
    return error ? null : data;
  } catch {
    return null;
  }
}

export async function verifyPlusPurchase(jws) {
  try {
    const { data, error } = await supabase.functions.invoke('verify-plus', { body: { jws } });
    return error ? null : data;
  } catch {
    return null;
  }
}

// Downloads and money progress for the owner (MoneyCard.jsx): both apps'
// downloads, free weeks and paying families (supabase/money_progress.sql
// in MathPop's repo). null if not allowed or offline.
// Apple's sales reports for both apps (supabase apple_sales_summary, run
// for PitchPop's stats too): all-time downloads per app. Null if not
// allowed or offline.
export async function loadAppleSales() {
  try {
    const { data, error } = await supabase.rpc('apple_sales_summary');
    return error ? null : data;
  } catch {
    return null;
  }
}

export async function loadMoneyProgress() {
  try {
    const { data, error } = await supabase.rpc('money_progress');
    return error ? null : data;
  } catch {
    return null;
  }
}

// The owner's stats for the other app (MathPop and PitchPop share one
// account and database): a server function by name, null if not allowed
// (the server lets only the stats viewers in) or offline.
// Settings > Play times: when this family's players played, in both apps.
export function loadMyPlayTimes(days = 21) {
  return ownerRpc('my_play_times', { days });
}

// Friends (Friends.jsx): only when signed in.
async function friendsRpc(name, args) {
  if (!(await sessionUser())) return null;
  return ownerRpc(name, args);
}
export const friendsState = () => friendsRpc('pip_friends_state');
export const sendFriendInvite = (email, keys) => friendsRpc('pip_send_invite', { p_email: email, p_keys: keys });
export const answerFriendInvite = (id, accept, keys = []) => friendsRpc('pip_answer_invite', { p_id: id, p_accept: accept, p_keys: keys });
export const cancelFriendInvite = (email) => friendsRpc('pip_cancel_invite', { p_email: email });
export const removeFriend = (id) => friendsRpc('pip_remove_friend', { p_id: id });
export const loadPals = (key) => friendsRpc('pip_pals', { p_key: key });
export const leaveSticker = (fromKey, fam, toKey, emoji) => friendsRpc('pip_leave_sticker', { p_from_key: fromKey, p_fam: fam, p_to_key: toKey, p_emoji: emoji });
export const loadMyStickers = (key, mark = false) => friendsRpc('pip_my_stickers', { p_key: key, p_mark: mark });
// Popping a sticker (like a poke), and the stickers I sent that friends popped.
export const popSticker = (key, id) => friendsRpc('pip_pop_sticker', { p_key: key, p_id: id });
export const loadPopNews = (key, mark = false) => friendsRpc('pip_pop_news', { p_key: key, p_mark: mark });

export async function ownerRpc(name, args) {
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? null : data;
  } catch {
    return null;
  }
}

// Which device and app version a family uses, and its general area (the
// phone's time zone and region setting, never GPS), for the owner's lists. Saved for the signed-in family, at most once a day
// per phone.
const PLACE_KEY = 'mathpop-family-place-v2';
export async function saveFamilyPlace(userId, platform, appVersion) {
  saveFamilyCity(userId);
  try {
    const { timeZone, region } = phoneArea();
    const { device, os } = await phoneDevice();
    const stamp = `${userId}|${platform}|${appVersion}|${timeZone}|${region}|${device}|${os}|${new Date().toDateString()}`;
    if (localStorage.getItem(PLACE_KEY) === stamp) return;
    const { error } = await supabase.from('mathpop_family_places').upsert({
      owner_id: userId,
      platform,
      time_zone: timeZone,
      region,
      device,
      os,
      app_version: appVersion && String(appVersion).slice(0, 20),
      updated_at: new Date().toISOString(),
    });
    if (!error) localStorage.setItem(PLACE_KEY, stamp);
  } catch {
    /* next time */
  }
}

// The owner's per-family stats (each player's rounds, sheets, place).
export async function loadFamilyStats() {
  try {
    const { data, error } = await supabase.rpc('mathpop_family_stats');
    return error ? null : data;
  } catch {
    return null;
  }
}

// The family's town, looked up by the server from the internet address
// (supabase/functions/family-city; the address isn't kept). Once a day.
const CITY_KEY = 'mathpop-family-city-v1';
async function saveFamilyCity(userId) {
  try {
    const stamp = `${userId}|${new Date().toDateString()}`;
    if (localStorage.getItem(CITY_KEY) === stamp) return;
    const { error } = await supabase.functions.invoke('family-city', { body: { app: 'mathpop' } });
    if (!error) localStorage.setItem(CITY_KEY, stamp);
  } catch {
    /* next time */
  }
}

// What a signed-in family does (finished rounds, screens opened), for the
// owner's timeline of each family (family_activity). Never gets in the
// way of playing.
let activityWho = { userId: null, profileKey: null };
export function setActivityWho(userId, profileKey) {
  activityWho = { userId: userId || null, profileKey: profileKey ? String(profileKey).slice(0, 80) : null };
}
const lastScreen = {};
export async function logActivity({ kind, what, correct = null, total = null }) {
  if (!activityWho.userId || !what) return;
  const name = String(what).slice(0, 40);
  if (kind === 'screen') {
    // The same screen again within 10 minutes isn't news.
    const key = `${activityWho.profileKey}|${name}`;
    if (lastScreen[key] && Date.now() - lastScreen[key] < 600000) return;
    lastScreen[key] = Date.now();
  }
  const num = (n) => (Number.isFinite(Number(n)) && n !== null ? Math.max(0, Math.min(1000, Math.round(Number(n)))) : null);
  try {
    await supabase.from('family_activity').insert({
      owner_id: activityWho.userId,
      app: 'mathpop',
      profile_key: activityWho.profileKey,
      kind: kind === 'round' ? 'round' : 'screen',
      what: name,
      correct: num(correct),
      total: num(total),
    });
  } catch {
    /* ignore */
  }
}

// The player now, for screenTime.js (time is sent after they leave).
export function activityWhoNow() {
  return { ...activityWho };
}

// Seconds spent in a game or tool (screenTime.js).
export async function logTime(what, secs, who = activityWho) {
  if (!who.userId || !what) return;
  try {
    await supabase.from('family_activity').insert({
      owner_id: who.userId,
      app: 'mathpop',
      profile_key: who.profileKey,
      kind: 'time',
      what: String(what).slice(0, 40),
      secs: Math.max(0, Math.min(86400, Math.round(secs))),
    });
  } catch {
    /* ignore */
  }
}

// For the owner: one family's minutes in each game or tool.
export function loadFamilyMinutes(email, app) {
  return ownerRpc('owner_family_minutes', { target_email: email, for_app: app });
}

// For the owner: one family's time in each game or screen, each stretch
// (to group the timeline into sessions).
export function loadFamilyTimeLog(email, app) {
  return ownerRpc('owner_family_time_log', { target_email: email, for_app: app });
}

// For the owner: one family's timeline in one app, newest first.
export function loadFamilyTimeline(email, app) {
  return ownerRpc('owner_family_timeline', { target_email: email, for_app: app });
}

// The most played games right now (all players, last 60 days, from the
// anonymous round counts): game ids, most played first, or null offline.
export async function loadPopularGames(limit = 6) {
  try {
    const { data, error } = await supabase.rpc('mathpop_popular_games', { p_limit: limit });
    return error || !Array.isArray(data) ? null : data;
  } catch {
    return null;
  }
}
