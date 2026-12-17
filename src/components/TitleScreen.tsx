/**
 * Title Screen for TOO MUCH.
 * Minimalist, punchy, retro arcade title screen with START JOURNEY and clear control instructions.
 */

import React from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { sound } from '../audio/soundManager';

interface TitleScreenProps {
  onStart: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, isMuted, onToggleMute }) => {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-4 sm:p-8 bg-stone-950 text-stone-100 scanlines overflow-hidden select-none">
      {/* Background ambient decorative elements */}
      <div className="absolute inset-0 bg-radial from-amber-950/20 via-stone-950/80 to-stone-950 pointer-events-none" />

      {/* Top Bar with Audio Control */}
      <div className="w-full flex items-center justify-end z-10 max-w-4xl">
        <button
          onClick={onToggleMute}
          className="flex items-center gap-2 px-3 py-1.5 rounded border border-stone-800 bg-stone-900/80 hover:bg-stone-800 text-xs text-stone-300 transition cursor-pointer"
          title="Toggle Audio"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-stone-500" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          <span>{isMuted ? 'MUTED' : 'AUDIO ON'}</span>
        </button>
      </div>

      {/* Center Stage: Title & Start Journey */}
      <div className="flex flex-col items-center text-center z-10 max-w-2xl my-auto py-2">
        <h1 className="font-pixel text-4xl sm:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-rose-400 to-purple-400 tracking-wider mb-6 leading-tight drop-shadow-lg">
          TOO MUCH
        </h1>

        {/* Start Button */}
        <button
          onClick={() => {
            sound.init();
            sound.playChoiceSelect();
            onStart();
          }}
          className="group relative px-8 sm:px-10 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 text-stone-950 font-pixel text-sm sm:text-base font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center gap-3 animate-pulse"
        >
          <Play className="w-5 h-5 fill-stone-950" />
          <span>START JOURNEY</span>
        </button>

        <div className="text-[11px] text-stone-400 font-retro mt-4 tracking-wider">
          PRESS SPACE OR TAP TO BEGIN
        </div>
      </div>

      {/* Bottom Controls Legend */}
      <div className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-3 sm:gap-6 py-2.5 px-4 rounded-lg bg-stone-900/60 border border-stone-800/80 text-xs text-stone-400 font-sans-ui z-10 mb-1">
        <div className="flex items-center gap-2">
          <kbd className="px-2 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700 font-mono text-[10px]">SPACE / ▲</kbd>
          <span>Jump Over Societal Rules & Barriers</span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-2 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700 font-mono text-[10px]">▼ / DUCK</kbd>
          <span>Slide Under Whispers & Pressure</span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-2 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-700 font-mono text-[10px]">1 / 2</kbd>
          <span>Choose Your Truth</span>
        </div>
      </div>
    </div>
  );
};
