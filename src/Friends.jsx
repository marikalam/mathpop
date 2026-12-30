import { useEffect, useState } from 'react';
import Pip from './Pip.jsx';
import { IslandMap } from './Island.jsx';
import { levelOf } from './dailyMath.js';
import {
  answerFriendInvite,
  cancelFriendInvite,
  friendsState,
  leaveSticker,
  loadMyStickers,
  loadPals,
  removeFriend,
  sendFriendInvite,
} from './cloud.js';
import { playBubblePop, playCorrectChime, playStickerPick, speak } from './sound.js';

// Friends: a grown-up invites another family by email (Settings > Family),
// the other grown-up accepts, and the kids they each chose can visit each
// other's Pip's Island and leave one emoji sticker a day. Brothers and
// sisters in the same account can too. No typing, no chat: only these
// stickers. All of it lives with the family account (pip_* in Supabase),
// so it's the same on every phone.
export const STICKERS = [
  ['⭐', 'a star'],
  ['🎉', 'a party popper'],
  ['👏', 'a clap'],
  ['💖', 'a heart'],
  ['🌈', 'a rainbow'],
  ['🚀', 'a rocket'],
  ['🦄', 'a unicorn'],
  ['🐶', 'a puppy'],
  ['🌸', 'a flower'],
  ['🍕', 'a pizza'],
  ['🏆', 'a trophy'],
  ['😄', 'a big smile'],
];
const sayOf = (e) => STICKERS.find((x) => x[0] === e)?.[1] || 'a sticker';
const names = (kids) => {
  const n = (kids || []).map((k) => k.name);
  return n.length <= 1 ? n[0] || '' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};
// "Eric Huang", or the kids' family when the grown-up gave no name.
const familyName = (f, kids) => (f && f !== 'A family' ? f : kids?.length ? `${names(kids)}'s family` : 'A family');

// ---- Pip's Island: visit brothers, sisters and friends ----------------

export function PipPals({ playerId }) {
  const [pals, setPals] = useState(undefined);
  const [got, setGot] = useState([]);
  const [visit, setVisit] = useState(null);
  useEffect(() => {
    let live = true;
    loadPals(playerId).then((r) => live && setPals(r));
    loadMyStickers(playerId, true).then((r) => live && setGot(r || []));
    return () => {
      live = false;
    };
  }, [playerId]);
  // Not signed in (or offline): nothing here.
  if (!pals) return null;
  const fresh = got.filter((s) => !s.seen);
  return (
    <div className="pals">
      {got.length > 0 && (
        <div className="pals-got">
          <b>
            <span aria-hidden="true">📦</span> Sticker chest
            {fresh.length > 0 && <i className="pals-tag">{fresh.length} new!</i>}
          </b>
          <ul>
            {got.slice(0, 12).map((s) => (
              <li key={s.id} className={`pals-cube${s.seen ? ' pals-cube-seen' : ' pals-new'}`} aria-label={`${s.emoji} from ${s.from}`}>
                <span className="pals-cube-top" aria-hidden="true" />
                <span className="pals-cube-face">
                  {s.emoji}
                  {!s.seen && (
                    <span className="pals-cube-pip">
                      <Pip size={22} mood="wave" wear={s.wear} />
                    </span>
                  )}
                </span>
                <span className="pals-cube-side" aria-hidden="true" />
                <small>{s.from}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
      {pals.length > 0 ? (
        <div className="pals-dock">
          <b>
            <span aria-hidden="true">🧭</span> Visit an island
          </b>
          <ul>
            {pals.map((p) => (
              <li key={`${p.fam}-${p.key}`}>
                <button
                  type="button"
                  onClick={() => {
                    playStickerPick();
                    speak(`Let's visit ${p.name}'s island!`);
                    setVisit(p);
                  }}
                >
                  <Pip size={40} mood="wave" wear={p.wear} />
                  <span className="pals-name">{p.name}</span>
                  <small>{p.step != null ? `Lv ${levelOf(p.step).n}` : p.fam === 0 ? 'Family' : 'Friend'}</small>
                  {p.sent && <i className="pals-sent">{p.sent}</i>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="pals-none">Ask a grown-up to add friends in Settings, so you can visit their islands.</p>
      )}
      {visit && (
        <Visit
          me={playerId}
          pal={visit}
          onLeft={(emoji) => setPals((all) => all.map((p) => (p.fam === visit.fam && p.key === visit.key ? { ...p, sent: emoji } : p)))}
          onClose={() => setVisit(null)}
        />
      )}
    </div>
  );
}

function Visit({ me, pal, onLeft, onClose }) {
  const [sent, setSent] = useState(pal.sent || null);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(null);
  const built = Object.keys(pal.tiles || {}).length;
  async function give(emoji) {
    if (sent || busy) return;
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
              {pop}
            </span>
          )}
        </div>
        {sent ? (
          <p className="pals-done">
            You left {sent} for {pal.name} today. Come back tomorrow to leave another!
          </p>
        ) : (
          <>
            <p className="pals-ask">Leave {pal.name} a sticker</p>
            <div className="pals-stickers">
              {STICKERS.map(([e, say]) => (
                <button key={e} type="button" aria-label={say} disabled={busy} onClick={() => give(e)}>
                  {e}
                </button>
              ))}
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
    // Gone after the burst; all popped: mark them seen.
    setTimeout(() => setFresh((f) => f.filter((y) => y.id !== x.id)), 1600);
    if (fresh.every((y) => next[y.id])) loadMyStickers(playerId, true);
  }
  return (
    <div className="sb-float" aria-label="Stickers for you">
      {shown.map((x, k) => (
        <button
          key={x.id}
          type="button"
          className={`sb-bubble sb-at${k}${popped[x.id] ? ' sb-popped' : ''}`}
          aria-label={popped[x.id] ? `${x.emoji} from ${x.from}` : `A sticker from ${x.from}: tap to pop`}
          onClick={(e) => {
            e.stopPropagation();
            pop(x);
          }}
        >
          <span className="sb-emoji">{x.emoji}</span>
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
        <p className="fr-note">Sign in to add friend families. Their kids and yours can visit each other&apos;s Pip&apos;s Island and leave emoji stickers.</p>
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
      sent: `Invite sent to ${email.trim()}. When they open MathPop signed in with that email, they can accept it in Settings.`,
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
        Friend families&apos; kids can visit each other&apos;s Pip&apos;s Island and leave one emoji sticker a day. There&apos;s no typing or chat, and only first names and levels are shown. Brothers and sisters in this account can already visit each other.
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
