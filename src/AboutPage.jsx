import Pip from './Pip.jsx';

// About MathPop: who made it and why (the owner's own story).
export default function AboutPage({ onDone }) {
  return (
    <div className="about-page">
      <div className="about-hero">
        <Pip size={84} mood="wave" />
        <div>
          <b>Hi! I made MathPop.</b>
          <small>A parent, and a software engineer</small>
        </div>
      </div>
      <section className="about-card">
        <h3>Why I made it</h3>
        <p>
          I have 3 young kids. I wanted games for them that are safe, that teach something real, and that follow the way we like to learn math at home: the
          same math concepts as Singapore math, one small step at a time.
        </p>
        <p>I couldn’t find quite what I wanted, so I started building it myself. MathPop is the result, and my kids test every game first.</p>
      </section>
      <section className="about-card">
        <h3>My background</h3>
        <p>
          I’ve been a software engineer for 13 years, working in big tech in the San Francisco Bay Area. Now I use that experience to make learning games, for my
          own kids and for yours.
        </p>
      </section>
      <section className="about-card">
        <h3>What I care about</h3>
        <ul>
          <li>
            <b>Safe.</b> Made for kids, with a grown-up check before buying or leaving the app.
          </li>
          <li>
            <b>Real learning.</b> Daily Math sheets, number bonds, bar models, times tables, and games that make kids think.
          </li>
          <li>
            <b>Growing up with it.</b> From counting dots to big multiplying, plus coding, chess and the color cube.
          </li>
        </ul>
      </section>
      <p className="about-thanks">Thank you for playing with your family. I hope your kids love it as much as mine do!</p>
      <div className="dm-actions">
        <button type="button" className="bakery-btn" onClick={onDone}>
          Back
        </button>
      </div>
    </div>
  );
}
