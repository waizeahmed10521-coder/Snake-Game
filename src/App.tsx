import { useRef } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { TouchControls } from './components/TouchControls';
import { DIFFICULTY_CONFIGS, DIFFICULTY_ORDER, Difficulty } from './game/types';
import { useSnakeGame } from './game/useSnakeGame';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const {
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
  } = useSnakeGame(canvasRef);

  const maxMultiplier = (config.maxSpeed / config.baseSpeed).toFixed(1);
  const canPause = gameState === 'PLAYING' || gameState === 'PAUSED';

  const renderDifficultySelector = (compact = false) => (
    <div
      className="grid grid-cols-3 gap-1 rounded-lg bg-[#101814] p-1 border border-white/[0.07]"
      role="group"
      aria-label="Difficulty level"
    >
      {DIFFICULTY_ORDER.map((level: Difficulty) => {
        const active = difficulty === level;
        return (
          <button
            key={level}
            type="button"
            onClick={() => setDifficulty(level)}
            aria-pressed={active}
            className={`whitespace-nowrap shrink-0 rounded-md px-3 ${
              compact ? 'py-1.5 text-xs' : 'py-2 text-sm'
            } font-medium transition-colors duration-150 ${
              active
                ? 'bg-[#2a4a3a] text-[#eef6f1] shadow-sm'
                : 'text-[#8ea397] hover:text-[#d7e5dc] hover:bg-white/[0.04]'
            }`}
          >
            {DIFFICULTY_CONFIGS[level].label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-[#111915] text-[#e6eee8] flex flex-col">
      {/* Compact single-row top bar */}
      <header className="w-full border-b border-white/[0.07]">
        <div className="mx-auto flex max-w-[980px] items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={returnToMenu}
            className="font-[family-name:var(--font-display)] text-xl font-semibold tracking-tight text-[#eef6f1] whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
          >
            Serpent
          </button>

          <div className="hidden sm:flex items-center gap-3 text-xs text-[#91a599] font-medium">
            <span className="whitespace-nowrap">{config.label}</span>
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              +{config.pointsPerApple} pts per apple
            </span>
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {snapshot.speedMultiplier.toFixed(2)}x speed
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#17221d] text-[#c7d6cc] hover:bg-[#203028] hover:text-[#eef6f1] transition-colors duration-150 shrink-0"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            {canPause && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#17221d] px-3.5 text-xs font-medium text-[#e6eee8] hover:bg-[#203028] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {gameState === 'PAUSED' ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main game workspace */}
      <main className="mx-auto flex w-full max-w-[980px] flex-1 flex-col items-center justify-center gap-6 px-4 py-5 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10 lg:py-8">
        {/* Game Canvas Stage */}
        <section className="flex w-full max-w-[560px] flex-col items-center gap-4 lg:w-[min(560px,calc(100dvh-148px))] lg:max-w-none shrink-0">
          {/* Compact mobile score strip */}
          <div className="flex w-full items-baseline justify-between px-1 lg:hidden">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-medium text-[#8ea397]">Score</span>
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#f2f7f4]">
                {snapshot.score}
              </span>
            </div>
            <div className="flex items-baseline gap-4 text-xs text-[#8ea397]">
              <span>
                Best{' '}
                <strong className="font-mono font-semibold tabular-nums text-[#d6e3da]">
                  {bestScore}
                </strong>
              </span>
              <span>
                Speed{' '}
                <strong className="font-mono font-semibold tabular-nums text-[#6ee7b7]">
                  {snapshot.speedMultiplier.toFixed(1)}x
                </strong>
              </span>
            </div>
          </div>

          {/* Canvas container */}
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[#2d4438] bg-[#15201b] shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
            <canvas
              ref={canvasRef}
              className="block h-full w-full touch-none select-none"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              aria-label="Snake game board"
            />

            {/* Title Menu Overlay */}
            {gameState === 'TITLE_MENU' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d1611]/78 px-6 text-center backdrop-blur-[3px]">
                <div className="animate-overlay-in flex w-full max-w-[320px] flex-col items-center gap-5">
                  <div className="space-y-2">
                    <h1
                      className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-[#f2f8f4]"
                      style={{ textWrap: 'balance' }}
                    >
                      Serpent
                    </h1>
                    <p className="text-sm leading-relaxed text-[#a6bbb0]">
                      Eat apples to grow and build speed. Avoid the walls and your own tail.
                    </p>
                  </div>

                  <div className="w-full space-y-2">
                    {renderDifficultySelector()}
                    <p className="text-xs text-[#8ea397]">
                      {config.description} · {config.gridSize}×{config.gridSize} board
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => startGame()}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#34d399] px-6 text-sm font-semibold text-[#0b1f16] hover:bg-[#5eead4] active:scale-[0.985] transition-all duration-150 whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start Game</span>
                  </button>

                  <p className="text-xs text-[#7f9488]">
                    Arrow keys or WASD to move · Space to pause
                  </p>
                </div>
              </div>
            )}

            {/* Paused Overlay */}
            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d1611]/76 px-6 text-center backdrop-blur-[3px]">
                <div className="animate-overlay-in flex w-full max-w-[260px] flex-col items-center gap-5">
                  <div className="space-y-1.5">
                    <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#f2f8f4]">
                      Paused
                    </h2>
                    <p className="font-mono text-xs tabular-nums text-[#9eb3a7]">
                      Score {snapshot.score} · {snapshot.applesEaten} apples ·{' '}
                      {snapshot.speedMultiplier.toFixed(2)}x
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={togglePause}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#34d399] px-5 text-sm font-semibold text-[#0b1f16] hover:bg-[#5eead4] transition-colors duration-150 whitespace-nowrap"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Resume</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startGame()}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#1a2822] px-5 text-sm font-medium text-[#e6eee8] hover:bg-[#23362d] transition-colors duration-150 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restart</span>
                    </button>
                    <button
                      type="button"
                      onClick={returnToMenu}
                      className="py-1.5 text-xs font-medium text-[#8fa498] hover:text-[#dce9e0] transition-colors whitespace-nowrap"
                    >
                      Back to menu
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {gameState === 'GAME_OVER' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d1611]/82 px-6 text-center backdrop-blur-[3px]">
                <div className="animate-overlay-in flex w-full max-w-[320px] flex-col items-center gap-5">
                  <div className="space-y-1.5">
                    <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#f2f8f4]">
                      Game Over
                    </h2>
                    <p className="text-sm text-[#a6bbb0]">
                      {snapshot.crashReason === 'wall'
                        ? 'You hit the wall'
                        : 'You ran into yourself'}
                    </p>
                  </div>

                  {/* Clean tabular summary row */}
                  <div className="grid w-full grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-3">
                    <div className="px-2">
                      <div className="text-[11px] font-medium text-[#8ea397]">Score</div>
                      <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#f2f8f4]">
                        {snapshot.score}
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="text-[11px] font-medium text-[#8ea397]">
                        Best ({config.label})
                      </div>
                      <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#fde68a]">
                        {bestScore}
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="text-[11px] font-medium text-[#8ea397]">Apples</div>
                      <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#6ee7b7]">
                        {snapshot.applesEaten}
                      </div>
                    </div>
                  </div>

                  {snapshot.isNewHighScore && (
                    <p className="text-xs font-medium text-[#fde68a]">
                      New high score saved for {config.label}
                    </p>
                  )}

                  <div className="w-full space-y-2.5">
                    {renderDifficultySelector(true)}
                    <button
                      type="button"
                      onClick={() => startGame()}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#34d399] px-6 text-sm font-semibold text-[#0b1f16] hover:bg-[#5eead4] active:scale-[0.985] transition-all duration-150 whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Play Again</span>
                    </button>
                  </div>

                  <p className="text-xs text-[#7f9488]">Press Enter or R to restart</p>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Touch Controls */}
          <TouchControls
            onDirection={queueDirection}
            disabled={gameState !== 'PLAYING'}
          />
        </section>

        {/* Right Side Control & Score Panel */}
        <aside className="flex w-full max-w-[560px] flex-col gap-6 lg:w-[290px] lg:pt-1">
          {/* Score readout (Desktop dominant, single-level surface) */}
          <div className="hidden lg:block border-b border-white/[0.08] pb-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#8ea397]">Score</span>
              {snapshot.isNewHighScore && gameState !== 'TITLE_MENU' && (
                <span className="text-xs font-medium text-[#fde68a]">New record</span>
              )}
            </div>
            <div className="mt-1 font-mono text-5xl font-semibold tracking-tight tabular-nums text-[#f2f8f4]">
              {snapshot.score}
            </div>
            <div className="mt-3 flex items-center gap-3 text-xs text-[#91a599]">
              <span>
                Best{' '}
                <strong className="font-mono font-medium tabular-nums text-[#e6eee8]">
                  {bestScore}
                </strong>
              </span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span>
                Apples{' '}
                <strong className="font-mono font-medium tabular-nums text-[#e6eee8]">
                  {snapshot.applesEaten}
                </strong>
              </span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span>
                Length{' '}
                <strong className="font-mono font-medium tabular-nums text-[#e6eee8]">
                  {snapshot.snakeLength}
                </strong>
              </span>
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="space-y-2.5 border-b border-white/[0.08] pb-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium text-[#d8e5dc]">Difficulty</h2>
              <span className="font-mono text-xs tabular-nums text-[#8ea397]">
                +{config.pointsPerApple} pts
              </span>
            </div>
            {renderDifficultySelector(true)}
            <p className="text-xs leading-relaxed text-[#8ea397]">
              {config.description}. Starts at {config.baseSpeed.toFixed(1)} tiles/s and ramps up with each apple.
            </p>
          </div>

          {/* Progressive Speed Meter */}
          <div className="space-y-2 border-b border-white/[0.08] pb-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium text-[#d8e5dc]">Speed</h2>
              <span className="font-mono text-xs tabular-nums text-[#6ee7b7]">
                {snapshot.speedMultiplier.toFixed(2)}x / {maxMultiplier}x
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[#1a2721]"
              role="progressbar"
              aria-valuenow={Math.round(snapshot.speedProgress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Current speed progress"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[#34d399] transition-transform duration-200 ease-out"
                style={{ transform: `scaleX(${Math.max(0.06, snapshot.speedProgress)})` }}
              />
            </div>
          </div>

          {/* Saved High Scores per level */}
          <div className="space-y-2.5 border-b border-white/[0.08] pb-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium text-[#d8e5dc]">High scores</h2>
              {overallBest > 0 && (
                <button
                  type="button"
                  onClick={resetHighScore}
                  className="text-xs font-medium text-[#809589] hover:text-[#dce9e0] transition-colors whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
            <dl className="space-y-1.5 text-sm">
              {DIFFICULTY_ORDER.map((level) => {
                const isCurrent = level === difficulty;
                return (
                  <div
                    key={level}
                    className={`flex items-center justify-between ${
                      isCurrent ? 'text-[#eef6f1]' : 'text-[#8ea397]'
                    }`}
                  >
                    <dt className="font-medium">{DIFFICULTY_CONFIGS[level].label}</dt>
                    <dd className="font-mono tabular-nums font-medium">
                      {highScores[level]}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap gap-2">
            {gameState === 'TITLE_MENU' ? (
              <button
                type="button"
                onClick={() => startGame()}
                className="inline-flex flex-1 h-10 items-center justify-center gap-2 rounded-lg bg-[#34d399] px-4 text-sm font-semibold text-[#0b1f16] hover:bg-[#5eead4] transition-colors duration-150 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Game</span>
              </button>
            ) : gameState === 'GAME_OVER' ? (
              <button
                type="button"
                onClick={() => startGame()}
                className="inline-flex flex-1 h-10 items-center justify-center gap-2 rounded-lg bg-[#34d399] px-4 text-sm font-semibold text-[#0b1f16] hover:bg-[#5eead4] transition-colors duration-150 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex flex-1 h-10 items-center justify-center gap-2 rounded-lg bg-[#23382e] px-4 text-sm font-medium text-[#eef6f1] hover:bg-[#2c473a] transition-colors duration-150 whitespace-nowrap"
                >
                  {gameState === 'PAUSED' ? (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#17221d] px-4 text-sm font-medium text-[#cfe0d5] hover:bg-[#203028] hover:text-[#eef6f1] transition-colors duration-150 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>
              </>
            )}
          </div>

          {/* Quiet keyboard controls reference */}
          <dl className="hidden lg:grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#8ea397]">
            <div className="flex items-center justify-between gap-2">
              <dt>Move</dt>
              <dd className="font-mono text-[#c5d6cb]">Arrows / WASD</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt>Pause</dt>
              <dd className="font-mono text-[#c5d6cb]">Space / P</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt>Restart</dt>
              <dd className="font-mono text-[#c5d6cb]">R</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt>Sound</dt>
              <dd className="font-mono text-[#c5d6cb]">M</dd>
            </div>
          </dl>
        </aside>
      </main>
    </div>
  );
}
