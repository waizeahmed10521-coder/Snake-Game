import { useCallback, useEffect, useRef, useState } from 'react';
import { gameAudio } from './audio';
import {
  calculateSpeed,
  calculateSpeedMultiplier,
  calculateSpeedProgress,
  createInitialSnake,
  DIRECTION_VECTORS,
  isOppositeDirection,
  isSelfCollision,
  isWallCollision,
  mapKeyToDirection,
  pointsEqual,
  spawnFood,
} from './engine';
import { renderGame } from './renderer';
import {
  loadDifficulty,
  loadHighScores,
  loadSoundMuted,
  saveDifficulty,
  saveHighScores,
  saveSoundMuted,
} from './storage';
import {
  CrashReason,
  DIFFICULTY_CONFIGS,
  Difficulty,
  Direction,
  FloatingText,
  GameSnapshot,
  GameState,
  HighScores,
  Particle,
  Point,
  PulseRing,
} from './types';

interface MutableGameData {
  snake: Point[];
  prevSnake: Point[];
  direction: Direction;
  inputQueue: Direction[];
  food: Point;
  score: number;
  applesEaten: number;
  speed: number;
  peakSpeed: number;
  crashReason: CrashReason;
  isNewHighScore: boolean;
  highScoreCelebrated: boolean;
  accumulator: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  pulseRings: PulseRing[];
  shakeMagnitude: number;
  lastFrameTime: number;
}

function createFreshData(gridSize: number, baseSpeed: number): MutableGameData {
  const snake = createInitialSnake(gridSize);
  return {
    snake,
    prevSnake: snake.map((p) => ({ ...p })),
    direction: 'RIGHT',
    inputQueue: [],
    food: spawnFood(gridSize, snake),
    score: 0,
    applesEaten: 0,
    speed: baseSpeed,
    peakSpeed: baseSpeed,
    crashReason: null,
    isNewHighScore: false,
    highScoreCelebrated: false,
    accumulator: 0,
    particles: [],
    floatingTexts: [],
    pulseRings: [],
    shakeMagnitude: 0,
    lastFrameTime: 0,
  };
}

export function useSnakeGame(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const [difficulty, setDifficultyState] = useState<Difficulty>(() => loadDifficulty());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [highScores, setHighScores] = useState<HighScores>(() => loadHighScores());
  const [isMuted, setIsMutedState] = useState<boolean>(() => {
    const muted = loadSoundMuted();
    gameAudio.setMuted(muted);
    return muted;
  });

  const config = DIFFICULTY_CONFIGS[difficulty];
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => ({
    score: 0,
    applesEaten: 0,
    snakeLength: 3,
    speed: config.baseSpeed,
    speedMultiplier: 1,
    speedProgress: 0,
    crashReason: null,
    isNewHighScore: false,
    peakSpeed: config.baseSpeed,
  }));

  const dataRef = useRef<MutableGameData>(createFreshData(config.gridSize, config.baseSpeed));
  const gameStateRef = useRef<GameState>(gameState);
  const difficultyRef = useRef<Difficulty>(difficulty);
  const highScoresRef = useRef<HighScores>(highScores);
  const reducedMotionRef = useRef<boolean>(false);

  gameStateRef.current = gameState;
  difficultyRef.current = difficulty;
  highScoresRef.current = highScores;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const listener = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const syncSnapshot = useCallback((d: MutableGameData, diff: Difficulty) => {
    const cfg = DIFFICULTY_CONFIGS[diff];
    setSnapshot({
      score: d.score,
      applesEaten: d.applesEaten,
      snakeLength: d.snake.length,
      speed: d.speed,
      speedMultiplier: calculateSpeedMultiplier(cfg, d.speed),
      speedProgress: calculateSpeedProgress(cfg, d.speed),
      crashReason: d.crashReason,
      isNewHighScore: d.isNewHighScore,
      peakSpeed: d.peakSpeed,
    });
  }, []);

  const startGame = useCallback(
    (overrideDifficulty?: Difficulty) => {
      gameAudio.unlock();
      const targetDiff = overrideDifficulty ?? difficultyRef.current;
      if (overrideDifficulty && overrideDifficulty !== difficultyRef.current) {
        setDifficultyState(overrideDifficulty);
        difficultyRef.current = overrideDifficulty;
        saveDifficulty(overrideDifficulty);
      }
      const cfg = DIFFICULTY_CONFIGS[targetDiff];
      const fresh = createFreshData(cfg.gridSize, cfg.baseSpeed);
      fresh.lastFrameTime = performance.now();
      dataRef.current = fresh;
      syncSnapshot(fresh, targetDiff);
      setGameState('PLAYING');
      gameStateRef.current = 'PLAYING';
      gameAudio.playStart();
    },
    [syncSnapshot]
  );

  const togglePause = useCallback(() => {
    const curr = gameStateRef.current;
    if (curr === 'PLAYING') {
      setGameState('PAUSED');
      gameStateRef.current = 'PAUSED';
      gameAudio.playPause(true);
    } else if (curr === 'PAUSED') {
      dataRef.current.lastFrameTime = performance.now();
      setGameState('PLAYING');
      gameStateRef.current = 'PLAYING';
      gameAudio.playPause(false);
    }
  }, []);

  const returnToMenu = useCallback(() => {
    const cfg = DIFFICULTY_CONFIGS[difficultyRef.current];
    const fresh = createFreshData(cfg.gridSize, cfg.baseSpeed);
    dataRef.current = fresh;
    syncSnapshot(fresh, difficultyRef.current);
    setGameState('TITLE_MENU');
    gameStateRef.current = 'TITLE_MENU';
  }, [syncSnapshot]);

  const setDifficulty = useCallback(
    (next: Difficulty) => {
      if (next === difficultyRef.current && gameStateRef.current === 'TITLE_MENU') return;
      setDifficultyState(next);
      difficultyRef.current = next;
      saveDifficulty(next);

      const cfg = DIFFICULTY_CONFIGS[next];
      if (gameStateRef.current === 'TITLE_MENU' || gameStateRef.current === 'GAME_OVER') {
        const fresh = createFreshData(cfg.gridSize, cfg.baseSpeed);
        dataRef.current = fresh;
        syncSnapshot(fresh, next);
      } else {
        // Switching difficulty mid-game cleanly restarts at the new level
        startGame(next);
      }
    },
    [startGame, syncSnapshot]
  );

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
      saveSoundMuted(next);
      if (!next) {
        gameAudio.unlock();
        gameAudio.playPause(false);
      }
      return next;
    });
  }, []);

  const resetHighScore = useCallback(() => {
    const next: HighScores = { easy: 0, medium: 0, hard: 0 };
    setHighScores(next);
    highScoresRef.current = next;
    saveHighScores(next);
  }, []);

  const queueDirection = useCallback((nextDir: Direction) => {
    const d = dataRef.current;
    if (gameStateRef.current !== 'PLAYING') return;

    const lastQueued = d.inputQueue.length > 0 ? d.inputQueue[d.inputQueue.length - 1] : d.direction;
    if (nextDir === lastQueued || isOppositeDirection(lastQueued, nextDir)) return;
    if (d.inputQueue.length < 2) {
      d.inputQueue.push(nextDir);
    }
  }, []);

  // Auto-pause when tab goes hidden
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && gameStateRef.current === 'PLAYING') {
        setGameState('PAUSED');
        gameStateRef.current = 'PAUSED';
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const dir = mapKeyToDirection(e.key);
      if (dir) {
        e.preventDefault();
        gameAudio.unlock();
        if (gameStateRef.current === 'PLAYING') {
          queueDirection(dir);
        } else if (gameStateRef.current === 'TITLE_MENU') {
          startGame();
        }
        return;
      }

      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          togglePause();
        } else if (e.key === ' ' && (gameStateRef.current === 'TITLE_MENU' || gameStateRef.current === 'GAME_OVER')) {
          startGame();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.key === 'Enter') {
        if (gameStateRef.current === 'TITLE_MENU' || gameStateRef.current === 'GAME_OVER') {
          e.preventDefault();
          startGame();
        } else if (gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED' || gameStateRef.current === 'GAME_OVER') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [queueDirection, startGame, toggleMute, togglePause]);

  // Spawn particle burst when eating an apple
  const spawnEatEffects = useCallback((d: MutableGameData, food: Point, pointsAwarded: number, isRecord: boolean) => {
    const cx = food.x + 0.5;
    const cy = food.y + 0.5;

    d.pulseRings.push({
      x: cx,
      y: cy,
      life: 0.36,
      maxLife: 0.36,
      color: isRecord ? '#fbbf24' : '#f87171',
    });

    const count = reducedMotionRef.current ? 4 : 11;
    const palette = isRecord
      ? ['#fbbf24', '#fde68a', '#34d399']
      : ['#ef4444', '#fca5a5', '#4ade80'];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 2.8;
      d.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: 0.08 + Math.random() * 0.09,
        color: palette[i % palette.length],
        alpha: 0.95,
        life: 0.42 + Math.random() * 0.16,
        maxLife: 0.58,
      });
    }

    d.floatingTexts.push({
      x: cx,
      y: cy - 0.25,
      text: `+${pointsAwarded}`,
      color: isRecord ? '#fde68a' : '#f1f5f9',
      life: 0.72,
      maxLife: 0.72,
    });
  }, []);

  // Main animation & fixed-timestep simulation loop
  useEffect(() => {
    let rafId = 0;

    const stepSimulation = (d: MutableGameData, diff: Difficulty) => {
      const cfg = DIFFICULTY_CONFIGS[diff];

      // Consume next buffered valid turn
      if (d.inputQueue.length > 0) {
        const candidate = d.inputQueue.shift()!;
        if (!isOppositeDirection(d.direction, candidate)) {
          d.direction = candidate;
        }
      }

      const vec = DIRECTION_VECTORS[d.direction];
      const currentHead = d.snake[0];
      const nextHead: Point = { x: currentHead.x + vec.x, y: currentHead.y + vec.y };
      const willEat = pointsEqual(nextHead, d.food);

      // Wall collision check
      if (isWallCollision(nextHead, cfg.gridSize)) {
        d.crashReason = 'wall';
        d.shakeMagnitude = 7;
        setGameState('GAME_OVER');
        gameStateRef.current = 'GAME_OVER';
        gameAudio.playGameOver();
        syncSnapshot(d, diff);
        return;
      }

      // Self collision check (ignore tail tip if it moves away on this tick)
      const bodyToCheck = willEat ? d.snake : d.snake.slice(0, -1);
      if (isSelfCollision(nextHead, bodyToCheck)) {
        d.crashReason = 'self';
        d.shakeMagnitude = 7;
        setGameState('GAME_OVER');
        gameStateRef.current = 'GAME_OVER';
        gameAudio.playGameOver();
        syncSnapshot(d, diff);
        return;
      }

      // Snapshot previous positions for smooth interpolation
      d.prevSnake = d.snake.map((p) => ({ ...p }));

      // Advance snake
      d.snake.unshift(nextHead);

      if (willEat) {
        const eatenFood = { ...d.food };
        d.applesEaten += 1;
        d.score += cfg.pointsPerApple;
        d.speed = calculateSpeed(cfg, d.applesEaten);
        if (d.speed > d.peakSpeed) {
          d.peakSpeed = d.speed;
        }
        // Extend prevSnake length so tail stays anchored during growth interpolation
        if (d.prevSnake.length < d.snake.length) {
          const tail = d.prevSnake[d.prevSnake.length - 1];
          d.prevSnake.push({ ...tail });
        }

        // Check high score
        const prevBest = highScoresRef.current[diff];
        let justBeatRecord = false;
        if (d.score > prevBest) {
          d.isNewHighScore = true;
          const updated: HighScores = { ...highScoresRef.current, [diff]: d.score };
          highScoresRef.current = updated;
          setHighScores(updated);
          saveHighScores(updated);
          if (prevBest > 0 && !d.highScoreCelebrated) {
            d.highScoreCelebrated = true;
            justBeatRecord = true;
          }
        }

        if (justBeatRecord) {
          gameAudio.playHighScore();
        } else {
          gameAudio.playEat(d.applesEaten);
        }

        spawnEatEffects(d, eatenFood, cfg.pointsPerApple, d.isNewHighScore);
        d.food = spawnFood(cfg.gridSize, d.snake);
        syncSnapshot(d, diff);
      } else {
        d.snake.pop();
      }
    };

    const tickEffects = (d: MutableGameData, dt: number) => {
      for (let i = d.particles.length - 1; i >= 0; i--) {
        const p = d.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= dt;
        if (p.life <= 0) d.particles.splice(i, 1);
      }

      for (let i = d.floatingTexts.length - 1; i >= 0; i--) {
        const ft = d.floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) d.floatingTexts.splice(i, 1);
      }

      for (let i = d.pulseRings.length - 1; i >= 0; i--) {
        const r = d.pulseRings[i];
        r.life -= dt;
        if (r.life <= 0) d.pulseRings.splice(i, 1);
      }

      if (d.shakeMagnitude > 0.1) {
        d.shakeMagnitude *= Math.pow(0.015, dt);
      } else {
        d.shakeMagnitude = 0;
      }
    };

    const loop = (now: number) => {
      const d = dataRef.current;
      const state = gameStateRef.current;
      const diff = difficultyRef.current;
      const cfg = DIFFICULTY_CONFIGS[diff];

      if (d.lastFrameTime === 0) d.lastFrameTime = now;
      const rawDt = (now - d.lastFrameTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      d.lastFrameTime = now;

      if (state === 'PLAYING') {
        const stepDuration = 1 / d.speed;
        d.accumulator += dt;
        let steps = 0;
        while (d.accumulator >= stepDuration && steps < 3) {
          d.accumulator -= stepDuration;
          stepSimulation(d, diff);
          steps++;
          if (gameStateRef.current !== 'PLAYING') {
            d.accumulator = 0;
            break;
          }
        }
      }

      if (state !== 'PAUSED') {
        tickEffects(d, dt);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cssSize = canvas.clientWidth;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(cssSize * dpr);
          if (targetW > 0 && (canvas.width !== targetW || canvas.height !== targetW)) {
            canvas.width = targetW;
            canvas.height = targetW;
          }

          ctx.save();
          ctx.scale(dpr, dpr);

          const stepDuration = 1 / d.speed;
          const tickProgress =
            state === 'PLAYING' ? Math.min(1, d.accumulator / stepDuration) : 1;

          const shakeOffset =
            d.shakeMagnitude > 0
              ? {
                  x: (Math.random() - 0.5) * 2 * d.shakeMagnitude,
                  y: (Math.random() - 0.5) * 2 * d.shakeMagnitude,
                }
              : { x: 0, y: 0 };

          renderGame(ctx, cssSize, {
            gridSize: cfg.gridSize,
            snake: d.snake,
            prevSnake: d.prevSnake,
            direction: d.direction,
            food: d.food,
            tickProgress,
            time: now,
            particles: d.particles,
            floatingTexts: d.floatingTexts,
            pulseRings: d.pulseRings,
            shakeOffset,
            crashReason: d.crashReason,
            isGameOver: state === 'GAME_OVER',
            isPaused: state === 'PAUSED',
            isTitle: state === 'TITLE_MENU',
            reducedMotion: reducedMotionRef.current,
          });

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, spawnEatEffects, syncSnapshot]);

  // Touch swipe helper handlers
  const touchStartRef = useRef<Point | null>(null);
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    gameAudio.unlock();
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const threshold = 24;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      queueDirection(dy > 0 ? 'DOWN' : 'UP');
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, [queueDirection]);

  const handleTouchEnd = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  const bestScore = highScores[difficulty];
  const overallBest = Math.max(highScores.easy, highScores.medium, highScores.hard);

  return {
    difficulty,
    config,
    gameState,
    snapshot,
    highScores,
    bestScore,
    overallBest,
    isMuted,
    startGame,
    togglePause,
    returnToMenu,
    setDifficulty,
    toggleMute,
    resetHighScore,
    queueDirection,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  };
}
