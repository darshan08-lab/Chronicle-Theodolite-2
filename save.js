/**
 * save.js
 * Persistent progression and settings storage using LocalStorage
 * with safe in-memory fallback for restricted/headless environments.
 */

const STORAGE_KEY = 'g1107_chronicle_theodolite_save_v1';

const DEFAULT_SAVE = {
  version: 1,
  unlockedLevel: 1,
  lastPlayedLevel: 1,
  completedLevels: {},
  totalScore: 0,
  settings: {
    sfxEnabled: true,
    musicEnabled: true,
    sfxVolume: 0.75,
    musicVolume: 0.45,
    showHints: true,
    aimAssist: true
  }
};

let memoryFallback = null;

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const testKey = '__ct_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export class SaveSystem {
  constructor() {
    this.data = this.load();
  }

  load() {
    const storage = getStorage();
    try {
      const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
      if (!raw) {
        return cloneDefaults();
      }
      const parsed = JSON.parse(raw);
      const merged = cloneDefaults();
      merged.unlockedLevel = Math.max(1, Math.min(15, Number(parsed.unlockedLevel) || 1));
      merged.lastPlayedLevel = Math.max(1, Math.min(merged.unlockedLevel, Number(parsed.lastPlayedLevel) || 1));
      if (parsed.completedLevels && typeof parsed.completedLevels === 'object') {
        merged.completedLevels = { ...parsed.completedLevels };
      }
      merged.totalScore = this.computeTotalScore(merged.completedLevels);
      if (parsed.settings && typeof parsed.settings === 'object') {
        merged.settings = { ...merged.settings, ...parsed.settings };
      }
      return merged;
    } catch {
      return cloneDefaults();
    }
  }

  save() {
    this.data.totalScore = this.computeTotalScore(this.data.completedLevels);
    const serialized = JSON.stringify(this.data);
    const storage = getStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, serialized);
        return true;
      } catch {
        memoryFallback = serialized;
        return false;
      }
    }
    memoryFallback = serialized;
    return true;
  }

  computeTotalScore(completedLevels) {
    let total = 0;
    for (const key of Object.keys(completedLevels || {})) {
      const entry = completedLevels[key];
      if (entry && typeof entry.bestScore === 'number') {
        total += entry.bestScore;
      }
    }
    return total;
  }

  hasProgress() {
    return (
      this.data.unlockedLevel > 1 ||
      Object.keys(this.data.completedLevels).length > 0
    );
  }

  isLevelUnlocked(levelId) {
    return levelId >= 1 && levelId <= this.data.unlockedLevel;
  }

  getLevelRecord(levelId) {
    return this.data.completedLevels[String(levelId)] || null;
  }

  recordLevelComplete(levelId, result, totalLevels = 15) {
    const key = String(levelId);
    const prev = this.data.completedLevels[key] || {
      bestScore: 0,
      bestTime: Infinity,
      bestAccuracy: 0,
      stars: 0,
      completions: 0
    };

    const updated = {
      bestScore: Math.max(prev.bestScore, result.score || 0),
      bestTime: Math.min(prev.bestTime, result.timeSeconds || Infinity),
      bestAccuracy: Math.max(prev.bestAccuracy, result.accuracy || 0),
      stars: Math.max(prev.stars, result.stars || 1),
      completions: (prev.completions || 0) + 1
    };

    this.data.completedLevels[key] = updated;
    if (levelId >= this.data.unlockedLevel && levelId < totalLevels) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.data.lastPlayedLevel = Math.min(totalLevels, levelId + 1);
    this.save();
    return updated;
  }

  setLastPlayedLevel(levelId) {
    this.data.lastPlayedLevel = Math.max(1, Math.min(15, levelId));
    this.save();
  }

  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
    return this.getSettings();
  }

  resetProgress() {
    const preservedSettings = { ...this.data.settings };
    this.data = cloneDefaults();
    this.data.settings = preservedSettings;
    this.save();
  }
}
