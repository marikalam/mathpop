import { useEffect, useState } from 'react';
import Pip from './Pip.jsx';
import StickerArt from './StickerArt.jsx';
import { IslandMap } from './Island.jsx';
import { levelOf } from './dailyMath.js';
import {
  answerFriendInvite,
  cancelFriendInvite,
  friendsState,
  leaveSticker,
  loadMyStickers,
  loadPals,
  loadPopNews,
  popSticker,
  removeFriend,
  sendFriendInvite,
} from './cloud.js';
import { playBubblePop, playCorrectChime, playStickerPick, speak } from './sound.js';

// Friends: a grown-up invites another family by email (Settings > Family),
// the other grown-up accepts, and the kids they each chose can visit each
// other's Pip's Island and leave one sticker a day. Brothers and
// sisters in the same account can too. No typing, no chat: only these
// stickers. All of it lives with the family account (pip_* in Supabase),
// so it's the same on every phone.
export const STICKERS = [
  ['⭐', 'a star'],
  ['💖', 'a heart'],
  ['🌸', 'a flower'],
  ['🐶', 'a puppy'],
  ['🐱', 'a kitten'],
  ['🐰', 'a bunny'],
  ['🧁', 'a cupcake'],
  ['🎈', 'a balloon'],
  ['🦋', 'a butterfly'],
  ['🌈', 'a rainbow'],
  ['🚀', 'a rocket'],
  ['🏆', 'a trophy'],
  ['👑', 'a crown'],
]
// Special stickers for MathPop Plus families. Everyone can add friends,
// visit islands and leave a sticker a day; these few show with a lock for
// the others, and tapping one shows the Plus offer.
export const PLUS_STICKERS = new Set(['🌈', '🚀', '🏆', '👑']);
const OLD_SAY = { '🎉': 'a balloon', '👏': 'a star', '😄': 'a sun', '🍕': 'a cookie', '🦄': 'a bunny' };
const sayOf = (e) => STICKERS.find((x) => x[0] === e)?.[1] || OLD_SAY[e] || 'a sticker';
const names = (kids) => {
  const n = (kids || []).map((k) => k.name);
  return n.length <= 1 ? n[0] || '' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
// "Alex Smith", or the kids' family when the grown-up gave no name.
const familyName = (f, kids) => (f && f !== 'A family' ? f : kids?.length ? `${names(kids)}'s family` : 'A family');

// ---- Pip's Island: visit brothers, sisters and friends ----------------

export function PipPals({ playerId, plus = true, onNeedPlus }) {
  const [pals, setPals] = useState(undefined);
  const [got, setGot] = useState([]);
  const [visit, setVisit] = useState(null);
  useEffect(() => {
    let live = true;
    loadPals(playerId).then((r) => live && setPals(r));
    loadMyStickers(playerId).then((r) => live && setGot(r || []));
    return () => {
      live = false;
    };
  }, [playerId]);
  // Not signed in (or offline): nothing here.
  if (!pals) return null;
  const fresh = got.filter((s) => !s.seen);
  return (
    <div className="pals">
      <div className="pals-card">
        <div className="pals-head">
          <b>Friends' islands</b>
          {fresh.length > 0 && <i className="pals-tag">{fresh.length} new sticker{fresh.length === 1 ? '' : 's'}</i>}
        </div>
        {pals.length > 0 ? (
          <ul className="pals-row">
            {pals.map((p) => (
              <li key={`${p.fam}-${p.key}`}>
                <button
                  type="button"
                  className="pals-friend"
                  onClick={() => {
                    playStickerPick();
                    // Visiting is free for everyone.
                    speak(`Let's visit ${p.name}'s island!`);
                    setVisit(p);
                  }}
                >
                  <span className="pals-face">
                    <Pip size={40} mood="wave" wear={p.wear} />
                  </span>
                  <span className="pals-name">{p.name}</span>
                  {p.last ? (
                    <small className={p.last.popped ? 'pals-popped' : 'pals-waiting'}>{p.last.popped ? 'Popped your ' : ''}<StickerArt id={p.last.emoji} size={16} />{p.last.popped ? '' : ' sent'}</small>
                  ) : (
                    <small>{p.step != null ? `Level ${levelOf(p.step).n}` : p.fam === 0 ? 'Family' : 'Friend'}</small>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pals-none">Ask a grown-up to add friends in Settings, so you can visit their islands.</p>
        )}
        {got.length > 0 && (
          <div className="pals-got">
            <small className="pals-got-label">Stickers for you</small>
            <ul>
              {got.slice(0, 12).map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`pals-chip${s.seen ? '' : ' pals-new'}`}
                    aria-label={s.seen ? `${sayOf(s.emoji)} from ${s.from}` : `A sticker from ${s.from}: tap to pop`}
                    onClick={() => {
                      if (s.seen) return speak(`${s.from} sent you ${sayOf(s.emoji)}`);
                      playBubblePop();
                      speak(`${s.from} sent you a sticker!`);
                      popSticker(playerId, s.id);
                      setGot((all) => all.map((y) => (y.id === s.id ? { ...y, seen: true } : y)));
                    }}
                  >
                    <span aria-hidden="true"><StickerArt id={s.seen ? s.emoji : 'bubble'} size={22} /></span>
                    {s.seen ? s.from : `Pop! · ${s.from}`}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {visit && (
        <Visit
          me={playerId}
          pal={visit}
          plus={plus}
          onNeedPlus={onNeedPlus}
          onLeft={(emoji) => setPals((all) => all.map((p) => (p.fam === visit.fam && p.key === visit.key ? { ...p, sent: emoji, last: { emoji, popped: false } } : p)))}
          onClose={() => setVisit(null)}
        />
      )}
    </div>
  );
}

function Visit({ me, pal, plus = true, onNeedPlus, onLeft, onClose }) {
  const [sent, setSent] = useState(pal.sent || null);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(null);
  const built = Object.keys(pal.tiles || {}).length;
  async function give(emoji) {
    if (sent || busy) return;
    // A special sticker without Plus: the offer, nothing sent.
    if (!plus && PLUS_STICKERS.has(emoji)) {
      playStickerPick();
      speak(`${sayOf(emoji)} is a special sticker for MathPop Plus. Pick another one!`);
      onNeedPlus?.('stickers');
      return;
    }
    setBusy(true);
    const r = await leaveSticker(me, pal.fam, pal.key, emoji);
    setBusy(false);
    if (r === 'left' || r === 'today') {
      const e = r === 'left' ? emoji : pal.sent || emoji;
      setSent(e);
      setPop(e);
      onLeft(e);
      if (r === 'left') {
        playCorrectChime();
        speak(`You left ${sayOf(emoji)} for ${pal.name}!`);
      }
    } else speak("That didn't work. Try again when you're online.");
  }
  return (
    <div className="pals-visit" role="dialog" aria-label={`${pal.name}'s island`}>
      <div className="pals-visit-card">
        <div className="pals-visit-head">
          <b>{pal.name}&apos;s island</b>
          <small>
            {pal.step != null ? `Level ${levelOf(pal.step).n} · ` : ''}
            {built ? `${built} ${built === 1 ? 'thing' : 'things'} built` : 'Nothing built yet'}
          </small>
        </div>
        <div className="pals-visit-map">
          <IslandMap tiles={pal.tiles} wear={pal.wear} />
          {pop && (
            <span key={pop} className="pals-pop" aria-hidden="true">
              <StickerArt id={pop} size={64} />
            </span>
          )}
        </div>
        {sent ? (
          <p className="pals-done">
            You left <StickerArt id={sent} size={22} /> for {pal.name} today. Come back tomorrow to leave another!
          </p>
        ) : (
          <>
            <p className="pals-ask">Leave {pal.name} a sticker</p>
            <div className="pals-stickers">
              {STICKERS.map(([e, say]) => {
                const locked = !plus && PLUS_STICKERS.has(e);
                return (
                  <button key={e} type="button" className={locked ? 'pals-sticker-plus' : ''} aria-label={locked ? `${say}, a Plus sticker` : say} disabled={busy} onClick={() => give(e)}>
                    <StickerArt id={e} size={40} />
                    {locked && <i className="pals-plus-tag">Plus</i>}
                  </button>
                );
              })}
            </div>
          </>
        )}
        <button type="button" className="pals-back" onClick={onClose}>
          Back to my island
        </button>
      </div>
    </div>
  );
}

// ---- Home: "Leo left you a sticker!" ----------------------------------

// Stickers from friends and family float on the home page in bubbles,
// over Pip's island. Tap one to pop it: it bursts and the sticker shows
// who sent it, then drops into the sticker chest. When the last one is
// popped they're all marked seen.
// On the home card: "Maddie popped your 💖!" when a friend popped a sticker
// this player sent (like a poke back). Tap or wait and it goes.
export function PopNews({ playerId }) {
  const [news, setNews] = useState([]);
  useEffect(() => {
    let live = true;
    setNews([]);
    loadPopNews(playerId, true).then((r) => {
      if (!live || !r?.length) return;
      setNews(r);
      playBubblePop();
      speak(r.length === 1 ? `${r[0].by} popped your sticker!` : `${r.length} friends popped your stickers!`);
    });
    return () => {
      live = false;
    };
  }, [playerId]);
  useEffect(() => {
    if (!news.length) return undefined;
    const t = setTimeout(() => setNews([]), 6000);
    return () => clearTimeout(t);
  }, [news]);
  if (!news.length) return null;
  const first = news[0];
  return (
    <button
      type="button"
      className="pop-news"
      onClick={(e) => {
        e.stopPropagation();
        setNews([]);
      }}
    >
      <span className="pop-news-pip">
        <Pip size={30} mood="wave" wear={first.wear} />
      </span>
      <span>
        <b>
          {first.by} popped your <StickerArt id={first.emoji} size={20} />!
        </b>
        {news.length > 1 && <small>and {news.length - 1} more</small>}
      </span>
    </button>
  );
}

export function StickerBubbles({ playerId }) {
  const [fresh, setFresh] = useState([]);
  const [popped, setPopped] = useState({});
  useEffect(() => {
    let live = true;
    setPopped({});
    loadMyStickers(playerId).then((r) => live && setFresh((r || []).filter((x) => !x.seen)));
    return () => {
      live = false;
    };
  }, [playerId]);
  const shown = fresh.slice(0, 3);
  if (!shown.length) return null;
  function pop(x) {
    if (popped[x.id]) return;
    playBubblePop();
    const next = { ...popped, [x.id]: Date.now() };
    setPopped(next);
    speak(`${x.from} sent you a sticker!`);
    // Gone after the burst. The friend who sent it sees it was popped.
    setTimeout(() => setFresh((f) => f.filter((y) => y.id !== x.id)), 1600);
    popSticker(playerId, x.id);
  }
  return (
    <div className="sb-float" aria-label="Stickers for you">
      {shown.map((x, k) => (
        <button
          key={x.id}
          type="button"
          className={`sb-bubble sb-at${k}${popped[x.id] ? ' sb-popped' : ''}`}
          aria-label={popped[x.id] ? `${sayOf(x.emoji)} from ${x.from}` : `A sticker from ${x.from}: tap to pop`}
          onClick={(e) => {
            e.stopPropagation();
            pop(x);
          }}
        >
          <span className="sb-emoji"><StickerArt id={x.emoji} size={30} /></span>
          {popped[x.id] && (
            <>
              <span className="sb-burst" aria-hidden="true">
                {Array.from({ length: 8 }, (_, i) => (
                  <i key={i} style={{ transform: `rotate(${i * 45}deg) translateY(-28px)` }} />
                ))}
              </span>
              <span className="sb-from">{x.from}</span>
            </>
          )}
        </button>
      ))}
      {fresh.length > 3 && <span className="sb-more">+{fresh.length - 3}</span>}
    </div>
  );
}

// ---- Settings > Family: grown-ups add and remove friend families -------

function KidPicks({ players, picked, onChange }) {
  return (
    <div className="fr-kids">
      {players.map((p) => (
        <label key={p.id} className={`fr-kid${picked.includes(p.id) ? ' fr-kid-on' : ''}`}>
          <input
            type="checkbox"
            checked={picked.includes(p.id)}
            onChange={(e) => onChange(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id))}
          />
          {p.name}
        </label>
      ))}
    </div>
  );
}

export function FriendsSettings({ players, signedIn, onSignIn }) {
  const [st, setSt] = useState(undefined);
  const [email, setEmail] = useState('');
  const [kids, setKids] = useState(() => players.map((p) => p.id));
  const [msg, setMsg] = useState('');
  const [answering, setAnswering] = useState({});
  const [busy, setBusy] = useState(false);
  const reload = () => friendsState().then((r) => setSt(r));
  useEffect(() => {
    if (signedIn) reload();
  }, [signedIn]);
  if (!signedIn)
    return (
      <div className="fr">
        <p className="fr-note">Sign in to add friend families. Their kids and yours can visit each other&apos;s Pip&apos;s Island and leave stickers.</p>
        {onSignIn && (
          <button type="button" className="fr-btn" onClick={onSignIn}>
            Sign in
          </button>
        )}
      </div>
    );
  async function invite(e) {
    e.preventDefault();
    if (!email.trim() || !kids.length || busy) return;
    setBusy(true);
    const r = await sendFriendInvite(email.trim(), kids);
    setBusy(false);
    const said = {
      sent: `Invite sent to ${email.trim()}. When they open MathPop signed in with that email, they'll see it on the home page.`,
      'bad-email': 'That email doesn’t look right. Check it and try again.',
      self: 'That’s your own email. Type the other family’s email.',
      'no-kids': 'Pick at least one of your kids.',
      'too-many': 'You have a lot of invites waiting. Cancel some first.',
    }[r];
    setMsg(said || 'Couldn’t send. Try again when online.');
    if (r === 'sent') {
      setEmail('');
      reload();
    }
  }
  async function answer(inv, accept) {
    const picked = answering[inv.id] || players.map((p) => p.id);
    if (accept && !picked.length) return;
    setBusy(true);
    await answerFriendInvite(inv.id, accept, picked);
    setBusy(false);
    setMsg(accept ? `You're friends with ${familyName(inv.family, inv.kids)}!` : '');
    reload();
  }
  return (
    <div className="fr">
      <p className="fr-note">
        Friend families&apos; kids can visit each other&apos;s Pip&apos;s Island and leave one sticker a day. There&apos;s no typing or chat, and only first names and levels are shown. Brothers and sisters in this account can already visit each other.
      </p>
      {st === undefined && <p className="fr-note">Loading…</p>}
      {st === null && <p className="fr-note">Couldn&apos;t load. Try again when online.</p>}
      {st?.incoming?.map((inv) => (
        <div key={inv.id} className="fr-card fr-invite">
          <b>{familyName(inv.family, inv.kids)} wants to be friends</b>
          <small>
            {inv.email} · their kids: {names(inv.kids)}
          </small>
          <span className="fr-label">Which of your kids?</span>
          <KidPicks players={players} picked={answering[inv.id] || players.map((p) => p.id)} onChange={(v) => setAnswering({ ...answering, [inv.id]: v })} />
          <div className="fr-row">
            <button type="button" className="fr-btn" disabled={busy} onClick={() => answer(inv, true)}>
              Accept
            </button>
            <button type="button" className="fr-btn fr-btn-quiet" disabled={busy} onClick={() => answer(inv, false)}>
              No thanks
            </button>
          </div>
        </div>
      ))}
      {st?.friends?.length > 0 && (
        <ul className="fr-list">
          {st.friends.map((f) => (
            <li key={f.id} className="fr-card">
              <b>{familyName(f.family, f.theirKids)}</b>
              <small>
                {names(f.theirKids)} ↔ {names(f.myKids)}
              </small>
              <button
                type="button"
                className="fr-remove"
                onClick={async () => {
                  if (!window.confirm(`Stop being friends with ${familyName(f.family, f.theirKids)}? Their stickers will be removed too.`)) return;
                  await removeFriend(f.id);
                  reload();
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="fr-card fr-form" onSubmit={invite}>
        <b>Add a friend family</b>
        <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" placeholder="The other parent’s MathPop email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <span className="fr-label">Which of your kids?</span>
        <KidPicks players={players} picked={kids} onChange={setKids} />
        <button type="submit" className="fr-btn" disabled={busy || !email.trim() || !kids.length}>
          Send invite
        </button>
        {msg && <p className="fr-msg">{msg}</p>}
      </form>
      {st?.sent?.length > 0 && (
        <ul className="fr-list">
          {st.sent.map((s) => (
            <li key={s.email} className="fr-card fr-waiting">
              <span>
                Waiting for <b>{s.email}</b>
                <small> · {names(s.kids)}</small>
              </span>
              <button
                type="button"
                className="fr-remove"
                onClick={async () => {
                  await cancelFriendInvite(s.email);
                  reload();
                }}
              >
                Cancel
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- A friend request, on the home page -------------------------------
// When another family invites this one, every child sees a card on the
// home page: the other kids' Pips and first names ("Mia and Sam want to
// be friends!"). Only a grown-up can answer: "Ask a grown-up" opens the
// grown-ups check, then a sheet with who it's from (the parent's name and
// email), their kids, and which of our kids can be friends with them
// (the child who tapped it is picked to start). Accept or No thanks.
export function FriendRequestCard({ players, playerId, wearFor, gated = (f) => f(), onAnswered }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(null);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  useEffect(() => {
    let live = true;
    friendsState().then((r) => live && setList(r?.incoming || []));
    return () => {
      live = false;
    };
  }, []);
  if (!list.length && !done) return null;
  if (done)
    return (
      <div className="frq frq-done" role="status">
        <span aria-hidden="true">🎉</span> {done}
      </div>
    );
  const inv = list[0];
  const kids = inv.kids || [];
  async function answer(accept) {
    if (accept && !picked.length) return;
    setBusy(true);
    const ok = await answerFriendInvite(inv.id, accept, picked);
    setBusy(false);
    if (ok === null || ok === 'no-kids') return;
    setOpen(null);
    setList((l) => l.slice(1));
    if (accept) {
      playCorrectChime();
      const mine = players.filter((p) => picked.includes(p.id)).map((p) => p.name);
      setDone(`${names(mine.map((name) => ({ name })))} ${mine.length > 1 ? 'are' : 'is'} now friends with ${names(kids)}! Visit them on Pip's Island.`);
      setTimeout(() => setDone(''), 6000);
    }
    onAnswered?.(accept);
  }
  return (
    <>
      <div className="frq" role="region" aria-label="Friend request">
        <span className="frq-tag">🤝 Friend request</span>
        <div className="frq-pips" aria-hidden="true">
          {kids.slice(0, 3).map((k) => (
            <span key={k.key} className="frq-pip">
              <Pip size={44} mood="wave" wear={k.wear || {}} />
            </span>
          ))}
        </div>
        <b className="frq-title">
          {names(kids) || 'A friend'} {kids.length > 1 ? 'want' : 'wants'} to be friends!
        </b>
        <small className="frq-from">From {familyName(inv.family, kids)} · visit each other&apos;s Pip&apos;s Island</small>
        <button
          type="button"
          className="frq-ask"
          onClick={() => {
            playStickerPick();
            gated(() => {
              setPicked([playerId]);
              setOpen(inv);
            });
          }}
        >
          Ask a grown-up
        </button>
        {list.length > 1 && <small className="frq-more">+{list.length - 1} more</small>}
      </div>
      {open && (
        <div className="frq-back" role="dialog" aria-modal="true" aria-labelledby="frq-h" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="frq-sheet">
            <span className="frq-grab" aria-hidden="true" />
            <h3 id="frq-h">Friend request</h3>
            <div className="frq-who">
              <div className="frq-pips">
                {kids.map((k) => (
                  <span key={k.key} className="frq-pip">
                    <Pip size={50} mood="wave" wear={k.wear || {}} />
                    <i>{k.name}</i>
                  </span>
                ))}
              </div>
              <p>
                <b>{familyName(inv.family, kids)}</b>
                <br />
                <small>{inv.email}</small>
              </p>
            </div>
            <p className="frq-note">Friends can visit each other&apos;s Pip&apos;s Island and leave one sticker a day. No chat or typing; only first names are shown.</p>
            <span className="frq-label">Who can be friends with {names(kids) || 'them'}?</span>
            <div className="frq-kids">
              {players.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`frq-kid${on ? ' frq-kid-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                  >
                    <Pip size={38} mood={on ? 'cheer' : 'wave'} wear={wearFor(p.id)} />
                    <span>{p.name}</span>
                    <em aria-hidden="true">{on ? '✓' : ''}</em>
                  </button>
                );
              })}
            </div>
            <button type="button" className="frq-yes" disabled={busy || !picked.length} onClick={() => answer(true)}>
              Accept
            </button>
            <button type="button" className="frq-no" disabled={busy} onClick={() => answer(false)}>
              No thanks
            </button>
          </div>
        </div>
      )}
    </>
  );
}
