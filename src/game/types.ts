export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type CrashReason = 'wall' | 'self' | null;

export interface Point {
  x: number;
  y: number;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  description: string;
  gridSize: number;
  /** Starting steps per second */
  baseSpeed: number;
  /** Added steps per second for each apple eaten */
  speedStep: number;
  /** Maximum steps per second */
  maxSpeed: number;
  /** Score awarded per apple eaten */
  pointsPerApple: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    description: 'Relaxed pace with gentle acceleration',
    gridSize: 18,
    baseSpeed: 5.5,
    speedStep: 0.22,
    maxSpeed: 12.5,
    pointsPerApple: 10,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced speed and steady ramp',
    gridSize: 20,
    baseSpeed: 8.0,
    speedStep: 0.34,
    maxSpeed: 16.5,
    pointsPerApple: 15,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    description: 'Fast start with sharp acceleration',
    gridSize: 22,
    baseSpeed: 11.0,
    speedStep: 0.45,
    maxSpeed: 21.0,
    pointsPerApple: 20,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

export interface HighScores {
  easy: number;
  medium: number;
  hard: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PulseRing {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface GameSnapshot {
  score: number;
  applesEaten: number;
  snakeLength: number;
  speed: number;
  speedMultiplier: number;
  speedProgress: number; // 0 to 1
  crashReason: CrashReason;
  isNewHighScore: boolean;
  peakSpeed: number;
}
