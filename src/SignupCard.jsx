import LogoMark from './LogoMark.jsx';
import Icon from './Icon.jsx';

// The family account, required to keep playing MathPop (like PitchPop):
// a new family first tries a Daily Math sheet and a game, then a grown-up
// signs up with email (or signs in), behind the parental gate. The kids'
// players and progress so far move into the account. There's no "Not
// now"; only without internet can kids play for now (App.jsx asks again
// once the phone is back online).
//
// A new family's 7-day free trial (plus.js) goes on in the account.
export default function SignupCard({ trial = false, offline = false, names = [], onSignUp, onSignIn, onOffline }) {
  const who = names.length === 1 ? `${names[0]}’s` : 'your kids’';
  return (
    <div className="handoff-backdrop" role="dialog" aria-modal="true" aria-labelledby="signup-title">
      <div className="handoff-card signup-card">
        <div className="welcome-logo">
          <LogoMark playing={1} />
        </div>
        <h2 id="signup-title" className="handoff-title">
          Great start! Now make your family account
        </h2>
        <p className="handoff-text">
          {`A grown-up signs up once with email to keep playing. It’s free${trial ? ', and the 7-day free trial goes on' : ''}. No payment details needed.`}
        </p>
        <ul className="signup-perks">
          <li>
            <Icon name="lock" /> {`Saves ${who} sheets, stars and progress`}
          </li>
          <li>
            <Icon name="phone" /> The same players on every iPhone, iPad and the website
          </li>
          <li>
            <Icon name="growth" /> Each child’s stats and what they got right or wrong
          </li>
          <li>
            <Icon name="star" /> One account for MathPop and PitchPop
          </li>
        </ul>
        {offline ? (
          <>
            <p className="handoff-text signup-offline">No internet right now. Sign up once you’re back online.</p>
            <button type="button" className="pill-btn-primary pill-btn-full" onClick={onOffline}>
              Play for now
            </button>
          </>
        ) : (
          <>
            <button type="button" className="pill-btn-primary pill-btn-full" onClick={onSignUp}>
              Sign up with email
            </button>
            <button type="button" className="signup-signin" onClick={onSignIn}>
              I have an account: sign in
            </button>
          </>
        )}
      </div>
    </div>
  );
}
