export const MASTERED_LEVEL = 5;
export const LP_MIN_PROGRESS_PCT = 20;

const TIER_BASE_XP = {
  1: 35,
  2: 80,
  3: 160,
};

export function xpForLevel(level) {
  if (level <= 0) return 0;
  return Math.round(100 * Math.pow(level, 1.5));
}

export function getLevelInfo(totalXp) {
  let level = 0;
  while (totalXp >= xpForLevel(level + 1)) {
    level += 1;
  }
  const currentFloor = xpForLevel(level);
  const nextCeil = xpForLevel(level + 1);
  const intoLevel = totalXp - currentFloor;
  const span = nextCeil - currentFloor;
  const progressPct = span > 0 ? Math.min(100, Math.round((intoLevel / span) * 100)) : 0;

  return {
    level,
    totalXp,
    intoLevel,
    span,
    progressPct,
    nextLevelXp: nextCeil,
  };
}

export function calculateProblemXp({ tier, isFirstClear }) {
  const base = TIER_BASE_XP[tier] ?? 60;
  return isFirstClear ? base : Math.max(10, Math.round(base * 0.15));
}

export function isNodeUnlocked(node, state, nodeMap) {
  if (node.comingSoon) return false;
  if (!node.requires || node.requires === 'center') return true;
  const parent = nodeMap.get(node.requires);
  if (!parent) return true;
  if (parent.comingSoon) return false;
  const parentLevel = getLevelInfo(state.nodeXp[parent.id] ?? 0).level;
  return parentLevel >= node.unlockLevel;
}

export function isNodeMastered(nodeId, state) {
  return getLevelInfo(state.nodeXp[nodeId] ?? 0).level >= MASTERED_LEVEL;
}

export function canUseLearningPoint(nodeId, state) {
  if (state.learningPoints <= 0) return false;
  const { progressPct } = getLevelInfo(state.nodeXp[nodeId] ?? 0);
  return progressPct >= LP_MIN_PROGRESS_PCT;
}

export function applyLearningPoint(nodeId, state) {
  if (!canUseLearningPoint(nodeId, state)) return state;
  const { level } = getLevelInfo(state.nodeXp[nodeId] ?? 0);
  return {
    ...state,
    learningPoints: state.learningPoints - 1,
    nodeXp: {
      ...state.nodeXp,
      [nodeId]: xpForLevel(level + 1),
    },
  };
}

/**
 * Albion-inspired Level of Mastery:
 * Specialization levels grant +2, Mastery/Group levels grant +1.
 */
export function calculateTotalMastery(nodes, state) {
  return nodes.reduce((sum, n) => {
    if (n.kind === 'center') return sum;
    const lvl = getLevelInfo(state.nodeXp[n.id] ?? 0).level;
    const weight = n.kind === 'spec' ? 2 : 1;
    return sum + lvl * weight;
  }, 0);
}
