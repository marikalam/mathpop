import { useEffect, useState } from 'react';
import Pip from './Pip.jsx';
import { CLOSET_ITEMS, CLOSET_KINDS, anItem, buy, closetFor, nextItem, rememberUnlocks, starsToSpend, stickerCount, tryOn, unlockedSet } from './pipCloset.js';
import { playCorrectChime, playStickerPick, speak, speakInLanguage } from './sound.js';

// Pip's Closet (pipCloset.js): hats, glasses and capes for Pip that unlock
// as the player earns stars. Tap one that's unlocked to put
// it on (tap again to take it off); the first time, Pip cheers. A locked
// one says how many more stars it needs.
// On Pip's Island (island): the closet slides up over the island, with a big
// Pip standing above it and the outfits in a glass panel; Done goes back to
// building.
export default function PipCloset({ plus = true, onNeedPlus, playerId, lang = 'en', island = false, onDone }) {
  // Japanese (the player's language is 日本語): words, item names and voice.
  const ja = lang === 'ja';
  const say = (text) => (ja ? speakInLanguage(text, 'ja-JP') : speak(text));
  const nameOf = (item) => (ja ? item.ja : item.name);
  const [closet, setCloset] = useState(() => closetFor(playerId));
  const [count, setCount] = useState(() => stickerCount(playerId));
  const [kind, setKind] = useState('hat');
  const [note, setNote] = useState(null);
  const [cheer, setCheer] = useState(0);
  // A shop prize the player tapped and can afford: asks before buying.
  const [ask, setAsk] = useState(null);
  // Pip says hello when the closet opens (in Japanese in Japanese mode).
  useEffect(() => {
    say(ja ? 'ピップの クローゼットだよ！ ふくを タップして、きせかえしてね！' : "Welcome to my closet! Tap an outfit to dress me up!");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    // Whatever the stickers have unlocked is saved for good (and synced).
    rememberUnlocks(playerId);
    const reload = () => {
      setCount(stickerCount(playerId));
      setCloset(closetFor(playerId));
    };
    window.addEventListener('mathpop-closet-changed', reload);
    window.addEventListener('mathpop-stickers-changed', reload);
    return () => {
      window.removeEventListener('mathpop-stickers-changed', reload);
      window.removeEventListener('mathpop-closet-changed', reload);
    };
  }, [playerId]);
  const next = nextItem(playerId);
  const open = unlockedSet(playerId);
  const unseen = new Set(CLOSET_ITEMS.filter((i) => open.has(i.id) && !closet.seen.includes(i.id)).map((i) => i.id));

  const toSpend = starsToSpend(playerId, count);

  function confirmBuy() {
    // Without Plus, kids wear what they have; new things come with Plus.
    if (!plus) {
      setAsk(null);
      onNeedPlus?.('closet');
      return;
    }
    const item = ask;
    setAsk(null);
    if (!item || !buy(playerId, item.id)) return;
    const { closet: after } = tryOn(playerId, item.id);
    setCloset(after);
    playCorrectChime();
    setCheer((n) => n + 1);
    const line = ja ? `じゃーん！ あたらしい ${item.ja}！` : `Ta-da! My new ${item.name}!`;
    setNote(line);
    say(line);
  }

  function tap(item) {
    setAsk(null);
    if (item.price && !open.has(item.id)) {
      if (toSpend >= item.price) {
        setAsk(item);
        setNote(ja ? `${item.ja}を ほし ${item.price}こで かう？` : `Buy ${anItem(item.name)} for ${item.price} stars?`);
      } else {
        const more = item.price - toSpend;
        const line = ja
          ? `あと ほし ${more}こで ${item.ja}が かえるよ。1かい おわると ほしが 1こ もらえるよ。`
          : `${more} more ${more === 1 ? 'star' : 'stars'} to buy ${anItem(item.name)}. Finish a round to get a star!`;
        setNote(line);
        say(line);
      }
      return;
    }
    if (open.has(item.id)) {
      const { closet: after, isNew } = tryOn(playerId, item.id);
      setCloset(after);
      if (isNew) {
        playCorrectChime();
        setCheer((n) => n + 1);
        const line = ja ? `じゃーん！ あたらしい ${item.ja}！` : `Ta-da! My new ${item.name}!`;
        setNote(line);
        say(line);
      } else {
        playStickerPick();
        const on = after.wear[item.kind] === item.id;
        const line = ja ? `${item.ja}、にあう？` : `Do you like my ${item.name}?`;
        setNote(on ? line : null);
        if (on) say(line);
      }
      return;
    }
    const more = item.need - count;
    const line = ja
      ? `あと ほし ${more}こで ${item.ja}！ 1かい おわると ほしが 1こ もらえるよ。`
      : `${more} more ${more === 1 ? 'star' : 'stars'} for ${anItem(item.name)}. Finish a round to get a star!`;
    setNote(line);
    say(line);
  }

  const stars = (
    <div className="closet-stars" aria-label={ja ? `つかえる ほし ${toSpend}こ` : `${toSpend} stars to spend`}>
      <span className="closet-star">★</span> {toSpend} <small className="closet-stars-label">{ja ? 'つかえる' : 'to spend'}</small>
    </div>
  );
  const stage = (
      <div className="closet-stage">
        {note && (
          <div className="closet-bubble">
            {note}
            {ask && (
              <span className="closet-buy-row">
                <button type="button" className="closet-buy" onClick={confirmBuy}>
                  {ja ? 'かう' : 'Buy'} · <span className="closet-star">★</span> {ask.price}
                </button>
                <button
                  type="button"
                  className="closet-buy-no"
                  onClick={() => {
                    setAsk(null);
                    setNote(null);
                  }}
                >
                  {ja ? 'あとで' : 'Not now'}
                </button>
              </span>
            )}
          </div>
        )}
        <span key={cheer} className={cheer ? 'closet-pip closet-pip-pop' : 'closet-pip'}>
          <Pip size={island ? 170 : 150} mood={cheer ? 'cheer' : 'wave'} wear={closet.wear} scene />
        </span>
      </div>
  );
  const picker = (
    <>
      <div className="closet-tabs" role="tablist">
        {CLOSET_KINDS.map(([id, label, jaLabel]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            className={`closet-tab${kind === id ? ' closet-tab-on' : ''}`}
            onClick={() => setKind(id)}
          >
            {ja ? jaLabel : label}
          </button>
        ))}
      </div>
      <div className="closet-grid">
        {CLOSET_ITEMS.filter((i) => i.kind === kind).map((item) => {
          const isOpen = open.has(item.id);
          const on = closet.wear[item.kind] === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`closet-item${on ? ' closet-item-on' : ''}${isOpen ? (unseen.has(item.id) ? ' closet-item-ready' : '') : ' closet-item-locked'}`}
              onClick={() => tap(item)}
              aria-label={isOpen ? `${nameOf(item)}${on ? (ja ? '、きている' : ', wearing') : ''}` : ja ? `${item.ja}、ほし ${item.price || item.need}こ` : item.price ? `${item.name}, ${item.price} stars to buy` : `${item.name}, unlocks at ${item.need} stars`}
            >
              <Pip size={62} wear={{ [item.kind]: item.id }} scene />
              {!isOpen && (
                <span className={`closet-price${item.price ? ` closet-price-shop${toSpend >= item.price ? ' closet-price-afford' : ''}` : ''}`}>
                  <span className="closet-star">★</span> {item.price || item.need}
                </span>
              )}
              {isOpen && unseen.has(item.id) && <span className="closet-new">{ja ? 'あたらしい' : 'NEW'}</span>}
            </button>
          );
        })}
      </div>
      {next && (
        <div className="closet-goal">
          <div className="closet-bar">
            <i style={{ width: `${Math.min(100, (toSpend / next.price) * 100)}%` }} />
          </div>
          <span>
            {ja
              ? `あと ほし ${next.price - toSpend}こで ${next.ja}が かえるよ！ 1かい おわるごとに ほしが 1こ もらえるよ。`
              : `${next.price - toSpend} more ${next.price - toSpend === 1 ? 'star' : 'stars'} to buy ${anItem(next.name)}. Every round you finish gets a star!`}
          </span>
        </div>
      )}
    </>
  );
  if (island)
    return (
      <div className="closet closet-island">
        {stage}
        <div className="closet-panel">
          <div className="closet-panel-top">
            {stars}
            <button type="button" className="closet-done" onClick={onDone}>
              {ja ? 'できた' : 'Done'}
            </button>
          </div>
          {picker}
        </div>
      </div>
    );
  return (
    <div className="closet">
      {stars}
      {stage}
      {picker}
    </div>
  );
}
