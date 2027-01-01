// When to show a Plus offer that shouldn't come every time (kept on this
// device: it's about what this phone has shown, not about the player).
const BYE_KEY = 'mathpop-island-bye-v1';
const day = () => new Date().toLocaleDateString('en-CA');

// Leaving Pip's Island without Plus: once a day for each child.
export function islandByeDue(playerId) {
  let seen = {};
  try {
    seen = JSON.parse(localStorage.getItem(BYE_KEY)) || {};
  } catch {
    /* nothing saved */
  }
  if (seen[playerId] === day()) return false;
  try {
    localStorage.setItem(BYE_KEY, JSON.stringify({ ...seen, [playerId]: day() }));
  } catch {
    /* private mode */
  }
  return true;
}
