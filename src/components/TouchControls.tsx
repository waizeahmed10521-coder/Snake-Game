import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Direction } from '../game/types';

interface TouchControlsProps {
  onDirection: (dir: Direction) => void;
  disabled: boolean;
}

export function TouchControls({ onDirection, disabled }: TouchControlsProps) {
  const buttonClass =
    'flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-[#1a2721] text-[#d9e5dc] active:scale-95 active:bg-[#2a3f34] disabled:opacity-40 transition-transform';

  return (
    <div
      className="grid grid-cols-3 gap-2 w-[160px] mx-auto lg:hidden select-none touch-manipulation"
      aria-label="Touch directional controls"
    >
      <div />
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onDirection('UP');
        }}
        disabled={disabled}
        className={buttonClass}
        aria-label="Move up"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
      <div />
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onDirection('LEFT');
        }}
        disabled={disabled}
        className={buttonClass}
        aria-label="Move left"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onDirection('DOWN');
        }}
        disabled={disabled}
        className={buttonClass}
        aria-label="Move down"
      >
        <ArrowDown className="h-5 w-5" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onDirection('RIGHT');
        }}
        disabled={disabled}
        className={buttonClass}
        aria-label="Move right"
      >
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}
