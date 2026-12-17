/**
 * Pause & Breathe Screen (Memory Journal).
 * Peaceful reading of story thoughts, with no rushing.
 */

import React from 'react';
import { Volume2, VolumeX, Play, RotateCcw, BookOpen, Feather } from 'lucide-react';
import { ChapterConfig, EncounteredThought } from '../types/game';

interface PauseModalProps {
  isOpen: boolean;
  chapter: ChapterConfig;
  distance: number;
  encounteredThoughts: EncounteredThought[];
  isMuted: boolean;
  onToggleMute: () => void;
  onResume: () => void;
  onRestartChapter: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  chapter,
  distance,
  encounteredThoughts,
  isMuted,
  onToggleMute,
  onResume,
  onRestartChapter,
}) => {
  if (!isOpen) return null;

  const progressPercent = Math.min(100, Math.round((distance / chapter.totalDistance) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pause and story journal"
      className="absolute inset-0 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 z-40 select-none animate-fade-in"
    >
      <div className="w-full max-w-2xl bg-stone-900/95 border border-stone-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-stone-100">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-800 flex items-start justify-between bg-stone-950/40">
          <div>
            <div className="flex items-center gap-2 text-xs font-pixel text-amber-400 mb-1">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>CHAPTER {chapter.numberRoman} · PAUSED</span>
            </div>
            <h2 className="font-serif-story text-xl sm:text-2xl text-stone-100 italic">
              {chapter.title}
            </h2>
            <p className="text-xs text-stone-400 font-sans-ui mt-0.5">
              {chapter.era} · {progressPercent}% completed
            </p>
          </div>

          <button
            onClick={onResume}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-pixel text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow"
          >
            <Play className="w-3.5 h-3.5 fill-stone-950" />
            <span>RESUME</span>
          </button>
        </div>

        {/* Scrollable Story Thoughts Log */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-stone-400 font-sans-ui font-semibold flex items-center gap-1.5">
              <Feather className="w-3.5 h-3.5 text-amber-400" />
              Story Thoughts
            </span>
            <span className="text-[11px] text-stone-500 font-mono">
              {encounteredThoughts.length} recorded
            </span>
          </div>

          {encounteredThoughts.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-stone-800 text-center text-xs text-stone-400 italic font-serif-story">
              &ldquo;Thoughts will softly gather here as you run forward.&rdquo;
            </div>
          ) : (
            <div className="space-y-3">
              {encounteredThoughts.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80 hover:border-stone-700 transition"
                >
                  <p className="font-serif-story italic text-sm sm:text-base text-amber-100/90 leading-relaxed">
                    &ldquo;{item.text}&rdquo;
                  </p>
                  {item.triggerBlush && (
                    <span className="inline-block mt-1 text-[11px] text-rose-400 font-sans-ui">
                      ♥ Flushed
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-stone-800 bg-stone-950/60 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-800 hover:bg-stone-800 text-stone-300 transition cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-stone-500" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>

            <button
              onClick={onRestartChapter}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-800 hover:bg-stone-800 text-stone-400 hover:text-stone-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart Chapter</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-stone-500 font-mono hidden sm:inline">
              Press [ESC] or [SPACE] to resume
            </span>
            <button
              onClick={onResume}
              className="px-5 py-2 rounded-lg bg-stone-100 hover:bg-white text-stone-950 font-sans-ui font-bold text-xs transition cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
