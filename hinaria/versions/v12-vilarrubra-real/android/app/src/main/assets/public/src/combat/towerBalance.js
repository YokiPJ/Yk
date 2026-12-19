export const TOWER_MIN_LEVEL = 25;
export const TOWER_REWARD_MULT = 0.65;
export const canEnterTower = level => Number.isFinite(level) && level >= TOWER_MIN_LEVEL;
export const scaleTowerReward = amount => Math.round(amount * TOWER_REWARD_MULT);
