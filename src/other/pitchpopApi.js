// PitchPop's stats, read from MathPop (owner only; the server checks).
import { ownerRpc } from '../cloud.js';
export { loadAppleSales, loadMoneyProgress } from '../cloud.js';
export const loadStats = (days) => ownerRpc('pitchpop_stats', { days });
export const loadStoreStats = (days) => ownerRpc('pitchpop_store_stats', { days });
export const loadFamilyStats = () => ownerRpc('pitchpop_family_stats');
