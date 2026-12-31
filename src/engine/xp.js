export const MASTERED_LEVEL = 5;
export const LP_MIN_PROGRESS_PCT = 20;

const TIER_BASE_XP = {
  1: 60,
  2: 120,
  3: 240,
};

/**
 * Total cumulative XP required to reach `level`.
 * Level 0 -> 0, Level 1 -> 100, Level 2 -> 283, Level 3 -> 520, Level 5 -> 1118.
 */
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

export function calculateProblemXp({ tier, isFirstClear, usedHint }) {
  const base = TIER_BASE_XP[tier] ?? 60;
  const clearMultiplier = isFirstClear ? 1 : 0.15;
  const hintMultiplier = usedHint ? 0.85 : 1.0;
  return Math.max(5, Math.round(base * clearMultiplier * hintMultiplier));
}

export function isNodeUnlocked(node, state, nodeMap) {
  if (!node.requires) return true;
  const parent = nodeMap.get(node.requires);
  if (!parent) return true;
  const parentXp = state.nodeXp[parent.id] ?? 0;
  const { level } = getLevelInfo(parentXp);
  return level >= node.unlockLevel;
}

export function isNodeMastered(nodeId, state) {
  const xp = state.nodeXp[nodeId] ?? 0;
  return getLevelInfo(xp).level >= MASTERED_LEVEL;
}

export function canUseLearningPoint(nodeId, state) {
  if (state.learningPoints <= 0) return false;
  const xp = state.nodeXp[nodeId] ?? 0;
  const { progressPct } = getLevelInfo(xp);
  return progressPct >= LP_MIN_PROGRESS_PCT;
}

export function applyLearningPoint(nodeId, state) {
  if (!canUseLearningPoint(nodeId, state)) return state;
  const xp = state.nodeXp[nodeId] ?? 0;
  const { level } = getLevelInfo(xp);
  const nextLevelXp = xpForLevel(level + 1);

  return {
    ...state,
    learningPoints: state.learningPoints - 1,
    nodeXp: {
      ...state.nodeXp,
      [nodeId]: nextLevelXp,
    },
  };
}
