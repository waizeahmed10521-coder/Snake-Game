import { Difficulty, HighScores } from './types';

const HIGH_SCORES_KEY = 'serpent_high_scores_v1';
const SOUND_MUTED_KEY = 'serpent_sound_muted_v1';
const DIFFICULTY_KEY = 'serpent_difficulty_v1';

const DEFAULT_SCORES: HighScores = {
  easy: 0,
  medium: 0,
  hard: 0,
};

export function loadHighScores(): HighScores {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return { ...DEFAULT_SCORES };
    const parsed = JSON.parse(raw) as Partial<HighScores>;
    return {
      easy: typeof parsed.easy === 'number' && Number.isFinite(parsed.easy) ? Math.max(0, Math.floor(parsed.easy)) : 0,
      medium:
        typeof parsed.medium === 'number' && Number.isFinite(parsed.medium) ? Math.max(0, Math.floor(parsed.medium)) : 0,
      hard: typeof parsed.hard === 'number' && Number.isFinite(parsed.hard) ? Math.max(0, Math.floor(parsed.hard)) : 0,
    };
  } catch {
    return { ...DEFAULT_SCORES };
  }
}

export function saveHighScores(scores: HighScores): void {
  try {
    window.localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(SOUND_MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(SOUND_MUTED_KEY, String(muted));
  } catch {
    // Ignore storage errors
  }
}

export function loadDifficulty(): Difficulty {
  try {
    const raw = window.localStorage.getItem(DIFFICULTY_KEY);
    if (raw === 'easy' || raw === 'medium' || raw === 'hard') {
      return raw;
    }
    return 'medium';
  } catch {
    return 'medium';
  }
}

export function saveDifficulty(difficulty: Difficulty): void {
  try {
    window.localStorage.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    // Ignore storage errors
  }
}
