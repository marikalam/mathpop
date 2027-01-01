import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';
import { buyPlus, manageSubscription, plusProducts, restorePlus, trialOffer } from './plus.js';
import Icon from './Icon.jsx';
import Pip from './Pip.jsx';
import { remindBeforeTrialEnds, weekdayName } from './trialReminder.js';

// MathPop Plus, for grown-ups: what it adds,
// and the subscription (iPhone app). Founding families, and everyone
// before Plus starts, already have it, free.
const IS_NATIVE = Capacitor.isNativePlatform();
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PIC = `${import.meta.env.BASE_URL}whatsnew/`;
const PRIVACY_URL = 'https://marikalam.github.io/apps/mathpop/privacy.html';

const FEATURES = [
  ['sparkle', '#8b5cf6', 'Pip’s Island and Closet, every day', 'Build, visit friends, and dress Pip in new things'],
  ['star', '#ffb020', 'All of MathPop, every day', 'Every sheet and game, as much as they like'],
  ['chart', '#2f6bff', 'Full progress report', 'Every topic, the tricky ones and mistakes to fix'],
  ['target', '#ef4444', 'Assign practice', 'Pick topics for each child to work on'],
  ['family', '#22a85a', 'One plan for the family', 'Every child, on every device'],
];
// Free vs Plus, in a small table.
const COMPARE = [
  ['Math sheets', '1 a day', 'Unlimited'],
  ['Games', '1 a day', 'Unlimited'],
  ['Pip’s Island', '1 visit a day', 'Every day'],
  ['Pip’s Closet', '–', '✓'],
  ['Progress report', 'Basic', 'Full'],
];

function periodName(product) {
  return /year/.test(product.identifier) ? 'year' : 'month';
}

export default function PlusScreen({ status, user, onStatus, onSignIn, openOutside, gated = (f) => f() }) {
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // 'loading', then 'ok' or 'failed' (offline, or the App Store slow):
  // failed shows a Try again button instead of "Loading prices…" for good.
  const [load, setLoad] = useState('loading');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!(!status.plus || status.why === 'paid' || status.why === 'trial')) return undefined;
    let live = true;
    setLoad('loading');
    const slow = setTimeout(() => live && setLoad((l) => (l === 'loading' ? 'failed' : l)), 15000);
    plusProducts().then((list) => {
      if (!live) return;
      setProducts(list);
      setLoad(list.length ? 'ok' : 'failed');
    });
    return () => {
      live = false;
      clearTimeout(slow);
    };
  }, [status.plus, status.why, tries]);
  const canBuy = !status.plus || status.why === 'trial';

  async function buy(id) {
    setBusy(true);
    setMessage('');
    try {
      const next = await buyPlus(id, user);
      onStatus(next);
      // Started the free week: a reminder two days before it ends.
      if (next.appleTrialEnds) {
        const set = await remindBeforeTrialEnds(next.appleTrialEnds, true);
        setMessage(`Your free week has started!${set ? ` We’ll remind you on ${weekdayName(new Date(new Date(next.appleTrialEnds).getTime() - 2 * 86400000))}, two days before it ends.` : ''}`);
      }
    } catch (err) {
      if (!/cancel/i.test(String(err?.message || err))) setMessage('The purchase didn’t go through. Please try again.');
    }
    setBusy(false);
  }

  async function restore() {
    setBusy(true);
    const next = await restorePlus(user);
    onStatus(next);
    setMessage(next.plus ? 'Plus is back on.' : 'No Plus subscription found for this Apple ID.');
    setBusy(false);
  }

  return (
    <div className="plus-screen pls">
      <div className="pls-hero">
        <i className="pls-spark pls-s1" aria-hidden="true">✦</i>
        <i className="pls-spark pls-s2" aria-hidden="true">✦</i>
        <i className="pls-spark pls-s3" aria-hidden="true">✦</i>
        <span className="pls-pip" aria-hidden="true">
          <Pip size={96} mood="cheer" wear={{ hat: 'crown' }} />
        </span>
        <span className="pls-badge"><Icon name="sparkle" /> MathPop Plus</span>
        <h3 className="pls-title">Everything MathPop, for the whole family</h3>
        {status.why === 'founder' && (
          <p className="plus-hero-text">You’re a founding family <Icon name="heart" /> Plus is free for you, for good. Thank you for being here early!</p>
        )}
        {status.why === 'gift' && (
          <p className="plus-hero-text">Plus is a gift for your family, free <Icon name="heart" /> Enjoy all of MathPop!</p>
        )}
        {status.why === 'early' && (
          <p className="plus-hero-text">Plus is free for everyone right now, and families using MathPop before it starts keep it free for good.</p>
        )}
        {status.why === 'paid' && status.appleTrialEnds && (
          <p className="plus-hero-text">
            Your free week ends on {weekdayName(status.appleTrialEnds)}, {new Date(status.appleTrialEnds).toLocaleDateString()}. Then your subscription starts. To stop it, tap Manage subscription before then.
          </p>
        )}
        {status.why === 'paid' && !status.appleTrialEnds && (
          <p className="plus-hero-text">
            Plus is on{status.paidUntil ? ` until ${new Date(status.paidUntil).toLocaleDateString()}` : ''}. Thank you for supporting MathPop!
          </p>
        )}
        {status.why === 'trial' && (
          <p className="plus-hero-text">
            Your free trial ends on {new Date(status.trialEnds).toLocaleDateString()}. Subscribe to keep all of MathPop after that.
          </p>
        )}
        {!status.plus && (
          <p className="plus-hero-text">
            {status.trialOver ? 'Your free trial is over. ' : ''}Unlimited sheets, games and Pip’s Island for every child.
          </p>
        )}
      </div>

      {/* What kids love most: their island and Pip's Closet. */}
      <div className="pls-pics" aria-hidden="true">
        <figure>
          <img src={`${PIC}island.jpg`} alt="" />
          <figcaption>Build all day</figcaption>
        </figure>
        <figure>
          <img src={`${PIC}dress.jpg`} alt="" />
          <figcaption>New things for Pip</figcaption>
        </figure>
      </div>

      <ul className="pls-list">
        {FEATURES.map(([icon, color, title, text]) => (
          <li key={title}>
            <span className="pls-icon" style={{ background: color }} aria-hidden="true">
              <Icon name={icon} />
            </span>
            <span className="pls-text">
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </li>
        ))}
      </ul>

      {!['founder', 'gift', 'early', 'paid'].includes(status.why) && (
        <table className="pls-compare">
          <thead>
            <tr>
              <th />
              <th>Free</th>
              <th className="pls-col-plus">Plus</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE.map(([what, free, plus]) => (
              <tr key={what}>
                <td>{what}</td>
                <td>{free}</td>
                <td className="pls-col-plus">{plus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {status.why === 'paid' && IS_NATIVE && (
        <button className="pill-btn-secondary pill-btn-full" onClick={manageSubscription}>
          Manage subscription
        </button>
      )}

      {canBuy && !IS_NATIVE && (
        <p className="plus-note">Subscribe in the MathPop iPhone app, then sign in here with the same family account.</p>
      )}

      {canBuy && IS_NATIVE && (
        <>
          {!user && (
            <div className="plus-signin">
              <p>Sign in to your family account first, so Plus works on all your devices.</p>
              <button className="pill-btn-secondary" onClick={onSignIn}>
                Sign in or create account
              </button>
            </div>
          )}
          <div className="plus-buy">
            {products.length === 0 && load === 'loading' && <p className="plus-note">Loading prices…</p>}
            {products.length === 0 && load === 'failed' && (
              <div className="plus-note">
                <p>Couldn’t reach the App Store. Check the internet connection.</p>
                <button className="pill-btn-secondary" onClick={() => setTries((n) => n + 1)}>
                  Try again
                </button>
              </div>
            )}
            {/* Yearly first (best value). Apple's 7-day free trial, when this
                Apple ID can have it: "Try 7 days free", then the price. */}
            {[...products].sort((a, b) => (periodName(a) === 'year' ? -1 : 1) - (periodName(b) === 'year' ? -1 : 1)).map((p) => {
              const trial = status.why !== 'trial' && trialOffer(p);
              const year = periodName(p) === 'year';
              const perMonth = year && p.price ? ` · ${(p.price / 12).toLocaleString(undefined, { style: 'currency', currency: p.currencyCode || 'USD' })}/month` : '';
              return (
                <button key={p.identifier} className={`plus-buy-btn pls-price${year ? ' plus-buy-best pls-best' : ''}`} disabled={busy} onClick={() => gated(() => buy(p.identifier))}>
                  {year && <i className="pls-ribbon">Best value</i>}
                  {trial ? (
                    <>
                      <strong>Try 7 days free</strong>
                      <span>
                        then {p.priceString} / {periodName(p)}
                        {perMonth}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>
                        {p.priceString} / {periodName(p)}
                      </strong>
                      <span>{year ? `Best value${perMonth}` : 'Billed monthly'}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
          <button className="back-link back-link-center" disabled={busy} onClick={restore}>
            Restore purchases
          </button>
          <p className="plus-legal">
            {products.some((p) => trialOffer(p)) && status.why !== 'trial'
              ? 'With the free trial, nothing is charged for 7 days; cancel any time before it ends and you won’t be charged. After the trial, '
              : ''}
            Payment is charged to your Apple ID when you confirm{products.some((p) => trialOffer(p)) && status.why !== 'trial' ? ' (or when the free trial ends)' : ''}. The subscription renews automatically unless
            it’s cancelled at least 24 hours before the end of the period; manage or cancel it in your App Store account settings.{' '}
            <button className="plus-link" onClick={() => openOutside(TERMS_URL)}>
              Terms of Use
            </button>{' '}
            ·{' '}
            <button className="plus-link" onClick={() => openOutside(PRIVACY_URL)}>
              Privacy Policy
            </button>
          </p>
        </>
      )}
      {message && <p className="plus-note">{message}</p>}
      <p className="pls-trust">No ads, ever · Cancel any time</p>
    </div>
  );
}
