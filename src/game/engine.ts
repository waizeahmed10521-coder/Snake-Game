import { DifficultyConfig, Direction, Point } from './types';

export const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

export function createInitialSnake(gridSize: number): Point[] {
  const centerX = Math.floor(gridSize / 2);
  const centerY = Math.floor(gridSize / 2);
  return [
    { x: centerX, y: centerY },
    { x: centerX - 1, y: centerY },
    { x: centerX - 2, y: centerY },
  ];
}

export function spawnFood(gridSize: number, snake: Point[]): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const freeCells: Point[] = [];

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!occupied.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return { x: 0, y: 0 };
  }

  const index = Math.floor(Math.random() * freeCells.length);
  return freeCells[index];
}

export function calculateSpeed(config: DifficultyConfig, applesEaten: number): number {
  const raw = config.baseSpeed + applesEaten * config.speedStep;
  return Math.min(config.maxSpeed, raw);
}

export function calculateSpeedMultiplier(config: DifficultyConfig, speed: number): number {
  return Number((speed / config.baseSpeed).toFixed(2));
}

export function calculateSpeedProgress(config: DifficultyConfig, speed: number): number {
  const range = config.maxSpeed - config.baseSpeed;
  if (range <= 0) return 0;
  return Math.max(0, Math.min(1, (speed - config.baseSpeed) / range));
}

export function isWallCollision(head: Point, gridSize: number): boolean {
  return head.x < 0 || head.y < 0 || head.x >= gridSize || head.y >= gridSize;
}

export function isSelfCollision(head: Point, body: Point[]): boolean {
  for (let i = 0; i < body.length; i++) {
    if (body[i].x === head.x && body[i].y === head.y) {
      return true;
    }
  }
  return false;
}

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

export function mapKeyToDirection(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'UP';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'DOWN';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'LEFT';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'RIGHT';
    default:
      return null;
  }
}
