import { DIRECTION_VECTORS } from './engine';
import { CrashReason, Direction, FloatingText, Particle, Point, PulseRing } from './types';

export interface RenderState {
  gridSize: number;
  snake: Point[];
  prevSnake: Point[];
  direction: Direction;
  food: Point;
  tickProgress: number;
  time: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  pulseRings: PulseRing[];
  shakeOffset: { x: number; y: number };
  crashReason: CrashReason;
  isGameOver: boolean;
  isPaused: boolean;
  isTitle: boolean;
  reducedMotion: boolean;
}

const BOARD_TILE_A = '#1c2b23';
const BOARD_TILE_B = '#21332a';
const BOARD_BORDER = '#2d4438';

export function renderGame(
  ctx: CanvasRenderingContext2D,
  size: number,
  state: RenderState
): void {
  const {
    gridSize,
    snake,
    prevSnake,
    direction,
    food,
    tickProgress,
    time,
    particles,
    floatingTexts,
    pulseRings,
    shakeOffset,
    crashReason,
    isGameOver,
    isTitle,
    reducedMotion,
  } = state;

  const cellSize = size / gridSize;
  const t = reducedMotion ? 1 : Math.max(0, Math.min(1, tickProgress));

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  // Fill deep base behind shake area
  ctx.fillStyle = '#15201b';
  ctx.fillRect(0, 0, size, size);

  if (!reducedMotion && (shakeOffset.x !== 0 || shakeOffset.y !== 0)) {
    ctx.translate(shakeOffset.x, shakeOffset.y);
  }

  // 1. Checkered board tiles
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? BOARD_TILE_A : BOARD_TILE_B;
      ctx.fillRect(x * cellSize, y * cellSize, Math.ceil(cellSize), Math.ceil(cellSize));
    }
  }

  // Subtle recessed inner vignette along walls so boundaries feel solid & unmistakable
  const vignette = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.34,
    size / 2,
    size / 2,
    size * 0.72
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(7, 13, 10, 0.36)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  // Inner wall hairline
  ctx.strokeStyle = isGameOver && crashReason === 'wall' ? 'rgba(239, 68, 68, 0.55)' : BOARD_BORDER;
  ctx.lineWidth = Math.max(2, cellSize * 0.08);
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // 2. Pulse rings (from eating apples)
  for (const ring of pulseRings) {
    const progress = 1 - ring.life / ring.maxLife;
    const radius = cellSize * (0.35 + progress * 1.15);
    ctx.save();
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = Math.max(0, (1 - progress) * 0.55);
    ctx.lineWidth = Math.max(1.5, cellSize * 0.1 * (1 - progress * 0.6));
    ctx.beginPath();
    ctx.arc(ring.x * cellSize, ring.y * cellSize, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Draw Food (orchard apple)
  drawApple(ctx, food, cellSize, time, reducedMotion);

  // 4. Interpolate snake positions for silky movement
  const interpPoints: Point[] = [];
  for (let i = 0; i < snake.length; i++) {
    const curr = snake[i];
    const prev = prevSnake[i] ?? prevSnake[prevSnake.length - 1] ?? curr;
    // Gentle linear interpolation on normal step
    const lx = prev.x + (curr.x - prev.x) * t;
    const ly = prev.y + (curr.y - prev.y) * t;
    interpPoints.push({ x: (lx + 0.5) * cellSize, y: (ly + 0.5) * cellSize });
  }

  // 5. Draw Snake shadow underneath body for tactile depth
  if (interpPoints.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(5, 11, 8, 0.34)';
    ctx.lineWidth = cellSize * 0.78;
    ctx.beginPath();
    const shadowOffset = Math.max(1.5, cellSize * 0.1);
    ctx.moveTo(interpPoints[0].x, interpPoints[0].y + shadowOffset);
    for (let i = 1; i < interpPoints.length; i++) {
      ctx.lineTo(interpPoints[i].x, interpPoints[i].y + shadowOffset);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 6. Draw Snake body (from tail to head so head overlaps cleanly)
  const totalSegments = interpPoints.length;
  for (let i = totalSegments - 1; i >= 1; i--) {
    const p1 = interpPoints[i];
    const p2 = interpPoints[i - 1];
    const ratio = i / Math.max(1, totalSegments - 1); // 0 near head, 1 at tail

    // Smooth taper only at the very end of the tail
    const tailTaper = i > totalSegments - 3 ? 1 - (i - (totalSegments - 3)) * 0.1 : 1;
    const segWidth = cellSize * 0.76 * tailTaper;

    // Rich emerald-jade gradient along length
    const r = Math.round(52 - ratio * 22);
    const g = Math.round(211 - ratio * 76);
    const b = Math.round(153 - ratio * 55);
    const bodyColor = isGameOver
      ? `rgb(${Math.round(92 - ratio * 20)}, ${Math.round(154 - ratio * 40)}, ${Math.round(126 - ratio * 30)})`
      : `rgb(${r}, ${g}, ${b})`;

    ctx.save();
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = segWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Subtle dorsal scale highlight on alternating segments
    if (i % 2 === 1 && !isGameOver) {
      ctx.fillStyle = 'rgba(225, 255, 240, 0.14)';
      ctx.beginPath();
      ctx.arc(p1.x, p1.y - cellSize * 0.04, segWidth * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Draw Snake Head with directional eyes & optional tongue flick
  if (interpPoints.length > 0) {
    const head = interpPoints[0];
    const dirVec = DIRECTION_VECTORS[direction];
    const foodCenterX = (food.x + 0.5) * cellSize;
    const foodCenterY = (food.y + 0.5) * cellSize;
    const distToFood = Math.hypot(foodCenterX - head.x, foodCenterY - head.y) / cellSize;

    // Tongue flick when approaching food or briefly idling on title
    if (!isGameOver && !isTitle && distToFood < 2.6 && Math.sin(time * 0.018) > 0.2) {
      drawTongue(ctx, head, dirVec, cellSize);
    }

    // Main head rounded capsule
    const headRadius = cellSize * 0.41;
    ctx.save();
    ctx.translate(head.x, head.y);
    const angle = Math.atan2(dirVec.y, dirVec.x);
    ctx.rotate(angle);

    // Subtle darker rim
    ctx.fillStyle = isGameOver ? '#4a6b5b' : '#1b7a57';
    drawRoundedRect(ctx, -headRadius * 0.92, -headRadius * 0.92, headRadius * 1.98, headRadius * 1.84, headRadius * 0.78);
    ctx.fill();

    // Main head gradient
    const headGrad = ctx.createRadialGradient(
      headRadius * 0.2,
      -headRadius * 0.25,
      headRadius * 0.1,
      0,
      0,
      headRadius * 1.15
    );
    if (isGameOver) {
      headGrad.addColorStop(0, '#8ca89a');
      headGrad.addColorStop(1, '#587867');
    } else {
      headGrad.addColorStop(0, '#6ee7b7');
      headGrad.addColorStop(0.55, '#34d399');
      headGrad.addColorStop(1, '#10b981');
    }
    ctx.fillStyle = headGrad;
    drawRoundedRect(ctx, -headRadius * 0.85, -headRadius * 0.84, headRadius * 1.84, headRadius * 1.68, headRadius * 0.72);
    ctx.fill();

    // Nostrils
    ctx.fillStyle = isGameOver ? 'rgba(30, 45, 38, 0.5)' : 'rgba(6, 78, 59, 0.45)';
    ctx.beginPath();
    ctx.arc(headRadius * 0.68, -headRadius * 0.2, Math.max(1, cellSize * 0.036), 0, Math.PI * 2);
    ctx.arc(headRadius * 0.68, headRadius * 0.2, Math.max(1, cellSize * 0.036), 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    const eyeX = headRadius * 0.18;
    const eyeY = headRadius * 0.42;
    const eyeR = Math.max(2.4, cellSize * 0.125);

    if (isGameOver) {
      // Expression: stunned X eyes
      ctx.strokeStyle = '#0e1813';
      ctx.lineWidth = Math.max(1.5, cellSize * 0.06);
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const cy = eyeY * side;
        const s = eyeR * 0.62;
        ctx.beginPath();
        ctx.moveTo(eyeX - s, cy - s);
        ctx.lineTo(eyeX + s, cy + s);
        ctx.moveTo(eyeX + s, cy - s);
        ctx.lineTo(eyeX - s, cy + s);
        ctx.stroke();
      }
    } else {
      for (const side of [-1, 1]) {
        const cy = eyeY * side;
        // Sclera
        ctx.fillStyle = '#f8faf9';
        ctx.beginPath();
        ctx.arc(eyeX, cy, eyeR, 0, Math.PI * 2);
        ctx.fill();

        // Pupil shifted slightly forward
        ctx.fillStyle = '#0c1712';
        ctx.beginPath();
        ctx.arc(eyeX + eyeR * 0.28, cy, eyeR * 0.56, 0, Math.PI * 2);
        ctx.fill();

        // Specular dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(eyeX + eyeR * 0.44, cy - eyeR * 0.22, eyeR * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Crash highlight ring on self/wall impact
    if (isGameOver) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = Math.max(2, cellSize * 0.09);
      ctx.beginPath();
      ctx.arc(head.x, head.y, cellSize * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 8. Burst particles
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha * (p.life / p.maxLife));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * cellSize, p.y * cellSize, Math.max(1.2, p.radius * cellSize), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Floating score texts
  for (const ft of floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * progress);
    ctx.font = `600 ${Math.round(Math.max(12, cellSize * 0.54))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(10, 18, 14, 0.7)';
    ctx.fillText(ft.text, ft.x * cellSize, ft.y * cellSize - progress * cellSize * 0.9 + 1.5);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x * cellSize, ft.y * cellSize - progress * cellSize * 0.9);
    ctx.restore();
  }

  ctx.restore();
}

function drawTongue(
  ctx: CanvasRenderingContext2D,
  head: Point,
  dir: Point,
  cellSize: number
): void {
  const startX = head.x + dir.x * cellSize * 0.42;
  const startY = head.y + dir.y * cellSize * 0.42;
  const tipX = head.x + dir.x * cellSize * 0.72;
  const tipY = head.y + dir.y * cellSize * 0.72;
  const perpX = -dir.y;
  const perpY = dir.x;
  const fork = cellSize * 0.085;

  ctx.save();
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = Math.max(1.4, cellSize * 0.055);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(tipX, tipY);
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + dir.x * fork + perpX * fork, tipY + dir.y * fork + perpY * fork);
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + dir.x * fork - perpX * fork, tipY + dir.y * fork - perpY * fork);
  ctx.stroke();
  ctx.restore();
}

function drawApple(
  ctx: CanvasRenderingContext2D,
  food: Point,
  cellSize: number,
  time: number,
  reducedMotion: boolean
): void {
  const cx = (food.x + 0.5) * cellSize;
  const cy = (food.y + 0.5) * cellSize;
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 0.005) * 0.055;
  const r = cellSize * 0.35 * pulse;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(5, 12, 8, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.92, r * 0.78, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stem
  ctx.strokeStyle = '#8b5e3c';
  ctx.lineWidth = Math.max(1.5, cellSize * 0.075);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.65);
  ctx.quadraticCurveTo(r * 0.14, -r * 1.12, r * 0.28, -r * 1.18);
  ctx.stroke();

  // Tiny leaf
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.ellipse(r * 0.34, -r * 0.92, r * 0.32, r * 0.16, -0.55, 0, Math.PI * 2);
  ctx.fill();

  // Main apple body (slightly heart-like round shape)
  const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.12, 0, r * 0.05, r * 1.15);
  grad.addColorStop(0, '#ff8787');
  grad.addColorStop(0.45, '#ef4444');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.arc(-r * 0.12, 0, r * 0.86, 0, Math.PI * 2);
  ctx.arc(r * 0.12, 0, r * 0.86, 0, Math.PI * 2);
  ctx.fill();

  // Crisp top highlight crescent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.26, r * 0.14, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
