import { Capacitor } from '@capacitor/core';
import LogoMark from './LogoMark.jsx';
import Icon from './Icon.jsx';

// MathPop Plus offer, for a grown-up, at the moments it matters: after a
// child's first finished sheet (once a day), and when the free day's sheet
// or game is used up. "Start free trial" goes to the Plus screen (behind
// the grown-ups check), where Apple's 7-day free trial is bought.
const IS_NATIVE = Capacitor.isNativePlatform();
// Kids love Pip's Island and the Closet most: those offers show them.
const PIC = `${import.meta.env.BASE_URL}whatsnew/`;
const PICTURE = { island: 'island.jpg', 'island-bye': 'island.jpg', friends: 'island.jpg', closet: 'dress.jpg', stickers: 'dress.jpg' };
const PERKS = {
  all: ['star', 'Every math sheet and game, as much as they like'],
  island: ['sparkle', 'Pip’s Island and Pip’s Closet every day, with new things to build and wear'],
  report: ['growth', 'Each child’s full progress report'],
  family: ['phone', 'One family plan: every child, every device'],
};

export default function PlusOffer({ reason, name, onTrial, onLater }) {
  const limit = reason !== 'first';
  const picture = PICTURE[reason];
  const perks = picture ? ['island', 'all', 'family', 'report'] : ['all', 'island', 'report', 'family'];
  const title =
    reason === 'island-bye'
      ? 'See you tomorrow on Pip’s Island!'
      : reason === 'island'
      ? 'That was today’s free visit to Pip’s Island!'
      : reason === 'closet'
        ? 'New things for Pip come with MathPop Plus'
        : reason === 'friends'
          ? 'Visiting friends comes with MathPop Plus'
          : reason === 'stickers'
            ? 'Special stickers come with MathPop Plus'
          : reason === 'game'
      ? 'That was today’s free game!'
      : reason === 'sheet'
        ? 'That was today’s free sheet!'
        : `${name ? `${name} did` : 'You did'} a great sheet!`;
  return (
    <div className="handoff-backdrop plus-offer-back" role="dialog" aria-modal="true" aria-labelledby="plus-offer-title">
      <div className="handoff-card signup-card">
        {picture ? (
          <img className="plus-offer-pic" src={PIC + picture} alt="" />
        ) : (
          <div className="welcome-logo">
            <LogoMark playing={1} />
          </div>
        )}
        <h2 id="plus-offer-title" className="handoff-title">
          {title}
        </h2>
        <p className="handoff-text">
          {picture
            ? 'Ask a grown-up: with MathPop Plus, build on your island and dress up Pip any time, all day.'
            : limit
              ? 'Ask a grown-up: with MathPop Plus, play as much as you like.'
              : 'Keep the learning going with MathPop Plus, for grown-ups:'}
        </p>
        <ul className="signup-perks">
          {perks.map((k) => (
            <li key={k}>
              <Icon name={PERKS[k][0]} /> {PERKS[k][1]}
            </li>
          ))}
        </ul>
        <button type="button" className="pill-btn-primary pill-btn-full" onClick={onTrial}>
          See MathPop Plus
        </button>
        <p className="plus-offer-small">{IS_NATIVE ? 'New families can try it free for 7 days. Yearly or monthly; cancel any time.' : 'Subscribe in the MathPop iPhone or iPad app.'}</p>
        <button type="button" className="handoff-stay" onClick={onLater}>
          {limit ? 'OK' : 'Not now'}
        </button>
      </div>
    </div>
  );
}
