/**
 * Prologue Sequence: The Flash-Forward typographic stamps.
 */

import React, { useEffect, useState } from 'react';
import { sound } from '../audio/soundManager';

interface PrologueProps {
  onComplete: () => void;
}

export const PrologueSequence: React.FC<PrologueProps> = ({ onComplete }) => {
  const [step, setStep] = useState<number>(0);

  useEffect(() => {
    sound.init();

    const timeline = [
      { delay: 500, fn: () => { setStep(1); sound.playStampHit(); } },
      { delay: 1800, fn: () => { setStep(2); sound.playStampHit(); } },
      { delay: 3100, fn: () => { setStep(3); sound.playStampHit(); } },
      { delay: 4400, fn: () => { setStep(4); sound.playStampHit(); } },
      { delay: 6000, fn: () => { setStep(5); } }, // Lingering question
      { delay: 9000, fn: () => { onComplete(); } },
    ];

    const timers = timeline.map(({ delay, fn }) => setTimeout(fn, delay));
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-stone-950 text-stone-100 scanlines overflow-hidden select-none p-6">
      {/* Background crowded silhouettes moving */}
      <div className="absolute inset-0 opacity-15 pointer-events-none flex items-end">
        <div className="w-[200%] h-48 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/30 via-purple-900/20 to-transparent animate-pulse" />
      </div>

      {/* Typographic Stamps */}
      <div className="flex flex-col items-center justify-center text-center space-y-6 max-w-2xl z-10 min-h-[320px]">
        {step >= 1 && step < 5 && (
          <div className="font-pixel text-3xl sm:text-5xl text-rose-500 tracking-wider transform -rotate-2 drop-shadow-md animate-bounce">
            TOO LOUD.
          </div>
        )}

        {step >= 2 && step < 5 && (
          <div className="font-pixel text-3xl sm:text-5xl text-amber-400 tracking-wider transform rotate-1 drop-shadow-md">
            TOO VIBRANT.
          </div>
        )}

        {step >= 3 && step < 5 && (
          <div className="font-pixel text-3xl sm:text-5xl text-purple-400 tracking-wider transform -rotate-1 drop-shadow-md">
            TOO SHINY.
          </div>
        )}

        {step >= 4 && step < 5 && (
          <div className="font-pixel text-4xl sm:text-6xl text-rose-400 font-extrabold tracking-widest scale-110 drop-shadow-xl animate-pulse">
            TOO MUCH.
          </div>
        )}

        {step >= 5 && (
          <div className="flex flex-col items-center space-y-4 animate-fade-in">
            <p className="font-serif-story italic text-2xl sm:text-4xl text-amber-200 tracking-wide leading-relaxed">
              &ldquo;Who decided it was too much?&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* Skip Button */}
      <button
        onClick={onComplete}
        className="absolute bottom-6 right-6 px-4 py-2 rounded bg-stone-900/80 hover:bg-stone-800 text-stone-400 hover:text-stone-200 border border-stone-800 text-xs font-pixel transition cursor-pointer z-20"
      >
        SKIP &gt;&gt;
      </button>
    </div>
  );
};
