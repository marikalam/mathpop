import { Capacitor } from '@capacitor/core';
import LogoMark from './LogoMark.jsx';
import Icon from './Icon.jsx';

// MathPop Plus offer, for a grown-up, at the moments it matters: after a
// child's first finished sheet (once a day), and when the free day's sheet
// or game is used up. "Start free trial" goes to the Plus screen (behind
// the grown-ups check), where Apple's 7-day free trial is bought.
const IS_NATIVE = Capacitor.isNativePlatform();

export default function PlusOffer({ reason, name, onTrial, onLater }) {
  const title =
    reason === 'game'
      ? 'That was today’s free game!'
      : reason === 'sheet'
        ? 'That was today’s free sheet!'
        : `${name ? `${name} did` : 'You did'} a great sheet!`;
  return (
    <div className="handoff-backdrop" role="dialog" aria-modal="true" aria-labelledby="plus-offer-title">
      <div className="handoff-card signup-card">
        <div className="welcome-logo">
          <LogoMark playing={1} />
        </div>
        <h2 id="plus-offer-title" className="handoff-title">
          {title}
        </h2>
        <p className="handoff-text">
          {reason === 'game' || reason === 'sheet' ? 'Ask a grown-up: with MathPop Plus, play as much as you like.' : 'Keep the learning going with MathPop Plus, for grown-ups:'}
        </p>
        <ul className="signup-perks">
          <li>
            <Icon name="star" /> Every math sheet and game, as much as they like
          </li>
          <li>
            <Icon name="growth" /> Each child’s full progress report
          </li>
          <li>
            <Icon name="phone" /> One family plan: every child, every device, and PitchPop too
          </li>
        </ul>
        <button type="button" className="pill-btn-primary pill-btn-full" onClick={onTrial}>
          {IS_NATIVE ? 'Start the 7-day free trial' : 'See MathPop Plus'}
        </button>
        <p className="plus-offer-small">{IS_NATIVE ? 'Free for 7 days, then yearly or monthly. Cancel any time.' : 'Subscribe in the MathPop iPhone or iPad app.'}</p>
        <button type="button" className="handoff-stay" onClick={onLater}>
          {reason === 'game' || reason === 'sheet' ? 'OK' : 'Not now'}
        </button>
      </div>
    </div>
  );
}
