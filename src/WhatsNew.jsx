import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Pip from './Pip.jsx';
import { playStickerPick, speak, speakInLanguage } from './sound.js';

// What's new after an update: a small gold "What's new" button on the home
// card, until the player has seen this update's cards. Tapping it slides up
// one card per new thing, with a real picture and a line Pip reads out.
// Seen is kept per player (and synced with the family account), so each
// child sees it once per update, on any phone.
//
// For the next update: add a new entry at the top of RELEASES (a new id),
// with its pictures in public/whatsnew/.
const KEY = 'mathpop-whats-new-v1';
const RELEASES = [
  {
    // App Store 1.17 ('1.17' below went out with 1.16).
    id: '1.17-b',
    cards: [
      {
        pic: 'full.jpg',
        title: 'Games fill the screen',
        line: 'Every game has its own world now, with a big new 3, 2, 1 to start.',
        ja: ['ゲームが ぜんがめんに！', 'どの ゲームも じぶんの せかいで、あたらしい 3・2・1 で スタート！'],
      },
      {
        pic: 'friends.jpg',
        title: 'Friend requests',
        line: 'When a friend asks, you see it on your home page. Ask a grown-up to say yes!',
        ja: ['ともだち しんせい', 'ともだちから とどくと ホームに でるよ。おうちの ひとに きいてね！'],
      },
      {
        pic: 'stickers.jpg',
        title: 'New friend stickers',
        line: 'Hand-drawn stickers to leave on your friends’ islands.',
        ja: ['あたらしい ステッカー', 'ともだちの しまに おいてこよう！'],
      },
    ],
  },
  {
    id: '1.17',
    cards: [
      {
        pic: 'move.jpg',
        title: 'Move Pip around!',
        line: 'Hold Pip, then drag Pip anywhere on your island. A quick tap still dresses Pip.',
        ja: ['ピップを うごかせるよ！', 'ピップを ながおしして、すきな ばしょに うごかしてね。'],
      },
      {
        pic: 'island.jpg',
        title: 'A bigger island, in 3D',
        line: 'More room to build, with palm trees, a dock and a little boat.',
        ja: ['しまが おおきく なったよ！', 'たてる ばしょが ふえて、ヤシの きや ボートも あるよ。'],
      },
      {
        pic: 'jobs.jpg',
        title: "Pip's jobs",
        line: 'A building job every day, then a math question about it for bonus blocks.',
        ja: ['ピップの おしごと', 'まいにち たてものの おしごとと さんすうの もんだいで ブロックが もらえるよ。'],
      },
      {
        pic: 'dress.jpg',
        title: 'Tap Pip to dress up',
        line: 'Hats, glasses and capes, right on your island.',
        ja: ['ピップを タップして きせかえ', 'ぼうしや マントを しまの うえで きせてね。'],
      },
    ],
  },
];
export const LATEST = RELEASES[0];
const PIC = `${import.meta.env.BASE_URL}whatsnew/`;

const readAll = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};
export const sawLatest = (playerId) => readAll()[playerId] === LATEST.id;
function markSeen(playerId) {
  const all = readAll();
  all[playerId] = LATEST.id;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* full: shows again next time */
  }
}

// The gold button on the home card, and the cards it opens.
export function WhatsNewButton({ playerId, lang = 'en' }) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [gone, setGone] = useState(() => sawLatest(playerId));
  if (gone) return null;
  const ja = lang === 'ja';
  return (
    <>
      <button
        type="button"
        className={`wn-pill${opened ? '' : ' wn-pill-glow'}`}
        onClick={() => {
          playStickerPick();
          setOpen(true);
          setOpened(true);
        }}
      >
        <span className="wn-spark" aria-hidden="true">
          {/* A purple sparkle on a white dot, so it shows on the yellow
              button (a yellow sparkle blended in). */}
          <svg viewBox="0 0 24 24">
            <path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z" fill="#7c4dff" />
            <path d="M19 3.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#ff5fa2" />
          </svg>
        </span>{' '}
        {ja ? 'あたらしい' : "What's new"}
        {!opened && <i className="wn-dot" aria-hidden="true" />}
      </button>
      {open && (
        <WhatsNew
          ja={ja}
          onClose={(done) => {
            setOpen(false);
            if (done) {
              markSeen(playerId);
              setGone(true);
            }
          }}
        />
      )}
    </>
  );
}

function WhatsNew({ ja, onClose }) {
  const cards = LATEST.cards;
  const [at, setAt] = useState(0);
  const card = cards[at];
  const [title, line] = ja ? card.ja : [card.title, card.line];
  const last = at === cards.length - 1;
  const say = (t) => (ja ? speakInLanguage(t, 'ja-JP') : speak(t));
  useEffect(() => {
    say(`${title} ${line}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  return createPortal(
    <div className="wn-back" role="dialog" aria-modal="true" aria-label={ja ? 'あたらしい こと' : "What's new"} onClick={(e) => e.target === e.currentTarget && onClose(false)}>
      <div className="wn-sheet">
        <span className="wn-grip" />
        <div className="wn-head">
          <span className="wn-pip">
            <Pip size={46} mood="cheer" />
          </span>
          <span>
            <small>{ja ? 'MathPop の あたらしい こと' : 'New in MathPop'}</small>
            <b>{title}</b>
          </span>
        </div>
        <div className="wn-card" key={at}>
          <img src={PIC + card.pic} alt="" />
          <p>{line}</p>
        </div>
        <div className="wn-dots" aria-hidden="true">
          {cards.map((_, k) => (
            <i key={k} className={k === at ? 'on' : ''} />
          ))}
        </div>
        <div className="wn-btns">
          {at > 0 ? (
            <button type="button" className="wn-skip" onClick={() => { playStickerPick(); setAt(at - 1); }}>
              {ja ? 'もどる' : 'Back'}
            </button>
          ) : (
            <button type="button" className="wn-skip" onClick={() => onClose(false)}>
              {ja ? 'あとで' : 'Later'}
            </button>
          )}
          <button
            type="button"
            className="wn-next"
            onClick={() => {
              playStickerPick();
              if (last) onClose(true);
              else setAt(at + 1);
            }}
          >
            {last ? (ja ? 'やってみよう！' : "Let's go!") : ja ? 'つぎ' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
