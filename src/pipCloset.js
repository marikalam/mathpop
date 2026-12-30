import { pendingStickers, playerStickers } from './stickerStore.js';

// Pip's Closet: hats, glasses, capes, places, friends and magic for Pip that unlock with the stars a
// player earns (a star for every finished round). Nothing is
// spent: stickers stay in the book, and each item unlocks for good once
// the player has that many stickers. Kept on this device, per player:
// { seen: [item ids already tried on], wear: { hat, glasses, cape } }.

const KEY = 'mathpop-pip-closet-v2';

// [id, kind, name, stars needed, Japanese name]. 0: everyone has it from the start.
const FREE_ITEMS = [
  ['party', 'hat', 'party hat', 0, 'パーティーぼうし'],
  ['round', 'glasses', 'round glasses', 0, 'まるメガネ'],
  ['bow', 'hat', 'bow', 2, 'リボン'],
  ['stars', 'glasses', 'star glasses', 3, 'ほしの メガネ'],
  ['cap', 'hat', 'baseball cap', 4, 'やきゅうぼう'],
  ['red', 'cape', 'red cape', 5, 'あかい マント'],
  ['crown', 'hat', 'crown', 7, 'おうかん'],
  ['sun', 'glasses', 'sunglasses', 9, 'サングラス'],
  ['bunny', 'hat', 'bunny ears', 11, 'うさみみ'],
  ['purple', 'cape', 'purple cape', 13, 'むらさきの マント'],
  ['hearts', 'glasses', 'heart glasses', 15, 'ハートの メガネ'],
  ['wizard', 'hat', 'wizard hat', 18, 'まほうつかいの ぼうし'],
  ['rainbow', 'cape', 'rainbow cape', 21, 'にじいろの マント'],
  ['gold', 'cape', 'gold cape', 25, 'きんいろの マント'],
].map(([id, kind, name, need, ja]) => (need ? { id, kind, name, price: need, ja } : { id, kind, name, need: 0, ja }));
// The shop: bigger prizes bought with stars (spent, unlike the free
// unlocks above), up to a Rainbow Pip at 150. [id, kind, name, price, Japanese name].
const SHOP_ITEMS = [
  ['lei', 'hat', 'flower crown', 10, 'はなの かんむり'],
  ['clouds', 'place', 'rainbow clouds', 8, 'にじと くも'],
  ['stage', 'place', 'spotlight stage', 12, 'スポットライトの ステージ'],
  ['pirate', 'hat', 'pirate hat', 14, 'かいぞくの ぼうし'],
  ['goggles', 'glasses', 'swim goggles', 15, 'ゴーグル'],
  ['forest', 'place', 'forest camp', 16, 'もりの キャンプ'],
  ['birdie', 'friend', 'bluebird friend', 18, 'あおい ことり'],
  ['chef', 'hat', 'chef hat', 20, 'コックさんの ぼうし'],
  ['farm', 'place', 'sunny farm', 20, 'ひなたの のうじょう'],
  ['beach', 'place', 'Hawaii beach', 22, 'ハワイの ビーチ'],
  ['notes', 'magic', 'dancing notes', 25, 'おどる おんぷ'],
  ['tophat', 'hat', 'top hat', 28, 'シルクハット'],
  ['monocle', 'glasses', 'fancy monocle', 30, 'モノクル'],
  ['snow', 'place', 'snowy mountains', 30, 'ゆきやま'],
  ['kitty', 'friend', 'kitty friend', 32, 'こねこ'],
  ['bubbles', 'magic', 'bubbles', 35, 'シャボンだま'],
  ['candy', 'place', 'candy land', 36, 'おかしの くに'],
  ['space', 'place', 'outer space', 40, 'うちゅう'],
  ['unicorn', 'hat', 'unicorn horn', 45, 'ユニコーンの つの'],
  ['puppy', 'friend', 'puppy friend', 50, 'こいぬ'],
  ['city', 'place', 'city at night', 48, 'よるの まち'],
  ['concert', 'place', 'concert hall', 55, 'コンサートホール'],
  ['sparkles', 'magic', 'sparkles', 60, 'キラキラ'],
  ['galaxy', 'cape', 'galaxy cape', 65, 'ぎんがの マント'],
  ['jungle', 'place', 'jungle', 62, 'ジャングル'],
  ['babypip', 'friend', 'baby Pip', 70, 'あかちゃん ピップ'],
  ['sea', 'place', 'under the sea', 80, 'うみの なか'],
  ['dragon', 'friend', 'little dragon', 90, 'ちいさな ドラゴン'],
  ['volcano', 'place', 'dino volcano', 100, 'きょうりゅうの かざん'],
  ['golden', 'magic', 'Golden Pip', 120, 'きんいろ ピップ'],
  ['rainbowpip', 'magic', 'Rainbow Pip', 150, 'にじいろ ピップ'],
].map(([id, kind, name, price, ja]) => ({ id, kind, name, price, ja }));
// Places are gone from the closet: Pip's home is the island now (a place
// covered it). Stars never spent on one come back by themselves.
export const CLOSET_ITEMS = [...FREE_ITEMS, ...SHOP_ITEMS].filter((i) => i.kind !== 'place');

// [kind, English tab, Japanese tab]
export const CLOSET_KINDS = [
  ['hat', 'Hats', 'ぼうし'],
  ['glasses', 'Glasses', 'メガネ'],
  ['cape', 'Capes', 'マント'],
  ['friend', 'Friends', 'ともだち'],
  ['magic', 'Magic', 'まほう'],
];

export const itemById = (id) => CLOSET_ITEMS.find((i) => i.id === id);
// "a bow", "an owl"; things named in the plural take none (sunglasses, bubbles).
export const anItem = (name) => (/s$/.test(name) ? name : `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`);

// Every sticker the player has earned: in the book, or waiting to be stuck.
export function stickerCount(playerId) {
  // Stars: one for every finished round (kept as the sticker records).
  return playerStickers(playerId).length + pendingStickers(playerId);
}

// Unlocked items are remembered for good (`unlocked`, synced with the
// family account), so an outfit never locks again: not on a phone where
// fewer stickers have come in yet, nor after the app is reinstalled.
const OLD_KEY = 'mathpop-pip-closet-v1';

function readAll() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

function writeOne(playerId, closet) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [playerId]: closet }));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event('mathpop-closet-changed'));
}

// A change made here: stamped with the time (the newest outfit wins when
// phones sync, closetSync.js) and sent to the family account.
function save(playerId, closet) {
  const stamped = { ...closet, at: new Date().toISOString() };
  writeOne(playerId, stamped);
  window.dispatchEvent(new CustomEvent('mathpop-closet-saved', { detail: playerId }));
}

const union = (a = [], b = []) => [...new Set([...a, ...b])];

// The first closet (bought with stars) carried over: everything bought
// stays unlocked, and Pip keeps wearing it.
function fromOldCloset(playerId) {
  try {
    const old = (JSON.parse(localStorage.getItem(OLD_KEY)) || {})[playerId];
    if (!old || !Array.isArray(old.owned)) return null;
    const owned = old.owned.filter((id) => itemById(id));
    return { seen: owned, unlocked: owned, wear: old.wear || {}, at: new Date().toISOString() };
  } catch {
    return null;
  }
}

const FREE = FREE_ITEMS.filter((i) => i.need === 0).map((i) => i.id);

const noPlace = (wear = {}) => {
  if (!wear.place) return wear;
  const { place, ...rest } = wear;
  return rest;
};

export function closetFor(playerId) {
  const saved = readAll()[playerId];
  if (saved) return { unlocked: [], ...saved, wear: noPlace(saved.wear) };
  const old = fromOldCloset(playerId);
  if (old) {
    writeOne(playerId, old);
    window.dispatchEvent(new CustomEvent('mathpop-closet-saved', { detail: playerId }));
    return old;
  }
  return { seen: FREE, unlocked: [], wear: {} };
}

// Everything this player can wear: unlocked by their stickers now, or
// unlocked before (on any phone).
// Shop prizes: owned once bought (or unlocked or tried on before the shop
// opened, when they came with stars alone).
export function unlockedSet(playerId) {
  const n = stickerCount(playerId);
  const c = closetFor(playerId);
  void n;
  // Everything is bought with stars except the two starting things;
  // whatever was unlocked or worn before stays owned.
  return new Set([...FREE, ...(c.unlocked || []), ...(c.bought || []), ...(c.seen || []).filter((id) => itemById(id)?.price)]);
}

// Stars left to spend: all earned, less what's been bought.
export function starsToSpend(playerId, count = stickerCount(playerId)) {
  const spent = (closetFor(playerId).bought || []).reduce((n, id) => n + (itemById(id)?.price || 0), 0);
  return Math.max(0, count - spent);
}

// Buys a shop prize with stars: true if bought.
export function buy(playerId, id) {
  const item = itemById(id);
  if (!item?.price || unlockedSet(playerId).has(id) || starsToSpend(playerId) < item.price) return false;
  const c = closetFor(playerId);
  save(playerId, { ...c, bought: union(c.bought, [id]) });
  return true;
}

// Saves (and syncs) what the stickers have unlocked, so it stays unlocked.
export function rememberUnlocks(playerId) {
  const c = closetFor(playerId);
  const open = [...unlockedSet(playerId)].filter((id) => itemById(id)?.need > 0);
  if (open.every((id) => c.unlocked.includes(id))) return;
  save(playerId, { ...c, unlocked: union(c.unlocked, open) });
}

// Takes in a player's closet from the family account. What's unlocked
// and what's been tried on are kept from both; the outfit is the newest
// one. Returns true when the account needs this phone's copy.
export function mergeCloudCloset(playerId, remote) {
  if (!remote || typeof remote !== 'object') return false;
  const local = closetFor(playerId);
  const seen = union(local.seen, remote.seen);
  const unlocked = union(local.unlocked, remote.unlocked);
  // Bought on any phone: kept (what's spent comes from this list).
  const bought = union(local.bought, remote.bought);
  const localNewer = Boolean(local.at && (!remote.at || local.at > remote.at));
  const wear = localNewer ? local.wear : remote.wear || local.wear || {};
  const at = localNewer ? local.at : remote.at || local.at;
  writeOne(playerId, { seen, unlocked, bought, wear, at });
  const accountMissing =
    unlocked.length > (remote.unlocked || []).length || seen.length > (remote.seen || []).length || bought.length > (remote.bought || []).length;
  return localNewer || accountMissing;
}

// Puts an unlocked item on (or takes it off, if it's already on). The
// first time, it's new: returns { closet, isNew }.
export function tryOn(playerId, id) {
  const c = closetFor(playerId);
  const item = itemById(id);
  if (!item || !unlockedSet(playerId).has(id)) return { closet: c, isNew: false };
  const isNew = !c.seen.includes(id);
  const wear = { ...c.wear, [item.kind]: c.wear[item.kind] === id && !isNew ? null : id };
  const next = { ...c, wear, seen: isNew ? [...c.seen, id] : c.seen, unlocked: union(c.unlocked, item.need ? [id] : []) };
  save(playerId, next);
  return { closet: next, isNew };
}

// Unlocked but not tried on yet (the home page's "New for Pip!" card).
export function newItems(playerId) {
  const c = closetFor(playerId);
  const open = unlockedSet(playerId);
  return CLOSET_ITEMS.filter((i) => open.has(i.id) && !c.seen.includes(i.id));
}

// The next item to unlock (what the stickers are going towards).
export function nextItem(playerId) {
  const open = unlockedSet(playerId);
  const left = starsToSpend(playerId);
  return CLOSET_ITEMS.filter((i) => i.price && !open.has(i.id) && i.price > left).sort((a, b) => a.price - b.price)[0] || null;
}
