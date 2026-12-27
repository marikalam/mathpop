import Pip from './Pip.jsx';
import { islandBlocks } from './Island.jsx';
import { PIECES, ProjectDrawing, projectState } from './Project.jsx';
import { totalStars, useStars } from './levels.js';

// Pip's World: the one button on the home page for Pip's things, so the
// home page stays simple. Here, one big card each: the Closet (dress Pip
// with stars), the Treehouse (built by stars from game levels) and the
// Island (build with blocks).
export default function PipWorld({ playerId, grade, wear, closetStars, closetNew, onOpen }) {
  useStars();
  const tree = projectState(totalStars(playerId));
  const isl = islandBlocks(playerId, grade);
  const cards = [
    {
      id: 'closet',
      name: "Pip's Closet",
      what: 'Dress Pip and pick where Pip lives.',
      badge: `★ ${closetStars}`,
      isNew: closetNew,
      art: <Pip size={58} mood="wave" wear={wear} />,
    },
    {
      id: 'project',
      name: tree.project.name,
      what: 'Win stars in game levels to build it.',
      badge: `${tree.built}/${PIECES}`,
      art: <ProjectDrawing project={tree.project} built={tree.built} size={58} />,
    },
    {
      id: 'island',
      name: "Pip's Island",
      what: 'Build anything with your blocks.',
      badge: `${isl.left} ${isl.left === 1 ? 'block' : 'blocks'}`,
      art: (
        <span className="pw-isl-art" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      ),
    },
  ];
  return (
    <div className="pw">
      {cards.map((c) => (
        <button key={c.id} type="button" className={`pw-card pw-${c.id}`} onClick={() => onOpen(c.id)}>
          <span className="pw-art">{c.art}</span>
          <span className="pw-text">
            <b>{c.name}</b>
            <span>{c.what}</span>
          </span>
          <span className="pw-badge">{c.badge}</span>
          {c.isNew && <span className="home-pair-new">NEW</span>}
        </button>
      ))}
    </div>
  );
}
