/**
 * In-game Minimalist HUD for TOO MUCH.
 * Clean, unboxed text metadata, zero visual clutter, accessible pause and audio controls.
 */

import React from 'react';
import { Volume2, VolumeX, Pause } from 'lucide-react';
import { ChapterConfig, PhysicalState } from '../types/game';

interface GameHUDProps {
  chapter: ChapterConfig;
  distance: number;
  physicalState: PhysicalState;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  chapter,
  distance,
  physicalState,
  isMuted,
  onToggleMute,
  onOpenPause,
}) => {
  const progressPercent = Math.min(100, Math.round((distance / chapter.totalDistance) * 100));

  return (
    <header className="absolute top-0 left-0 right-0 p-3 sm:p-4 flex items-start justify-between pointer-events-none z-20 select-none">
      {/* Chapter Metadata: Clean unboxed typography */}
      <div className="pointer-events-auto flex flex-col gap-0.5">
        <div className="flex items-center gap-2 text-xs font-pixel text-stone-200">
          <span className="text-amber-400 font-bold">CH {chapter.numberRoman}</span>
          <span className="text-stone-500" aria-hidden="true">·</span>
          <span className="truncate max-w-[200px] sm:max-w-xs">{chapter.title}</span>
        </div>
        <div className="text-[11px] text-stone-400 font-sans-ui flex items-center gap-1.5">
          <span>{chapter.era}</span>
          <span className="text-stone-600" aria-hidden="true">·</span>
          <span className="font-mono text-stone-400">{progressPercent}%</span>
        </div>
      </div>

      {/* Right Controls: Interactive Buttons */}
      <div className="pointer-events-auto flex items-center gap-2 text-xs">
        {/* Subtle Mood Note (Qualitative) */}
        {physicalState.blush && (
          <span className="hidden sm:inline-block text-[11px] text-rose-300 font-sans-ui italic mr-1 animate-pulse">
            ♥ Flushed
          </span>
        )}

        {/* Pause Button */}
        <button
          onClick={onOpenPause}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-stone-900/80 hover:bg-stone-800 border border-stone-800 text-stone-200 hover:text-white transition cursor-pointer text-[11px] font-sans-ui"
          title="Pause (Esc / P)"
        >
          <Pause className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Pause</span>
        </button>

        {/* Audio Mute Button */}
        <button
          onClick={onToggleMute}
          className="p-1.5 rounded-md bg-stone-900/80 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-stone-100 transition cursor-pointer"
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-stone-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
        </button>
      </div>
    </header>
  );
};
