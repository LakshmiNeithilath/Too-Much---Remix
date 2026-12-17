/**
 * Choice Gate Dialog Modal.
 * Clean, heartfelt, uncluttered life crossroads.
 * Optimized for both laptop (Keyboard 1 & 2) and mobile (Generous touch targets).
 * Free of unnecessary meta distractors and subtexts.
 */

import React, { useEffect } from 'react';
import { ChoiceGate } from '../types/game';
import { sound } from '../audio/soundManager';

interface ChoiceDialogProps {
  gate: ChoiceGate;
  onSelectOption: (optionIndex: number) => void;
}

export const ChoiceDialog: React.FC<ChoiceDialogProps> = ({ gate, onSelectOption }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') {
        sound.playChoiceSelect();
        onSelectOption(0);
      } else if (e.key === '2' && gate.options.length > 1) {
        sound.playChoiceSelect();
        onSelectOption(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gate.options.length, onSelectOption]);

  return (
    <div className="absolute inset-0 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-30 select-none animate-fade-in">
      <div className="w-full max-w-xl bg-stone-900/95 border-2 border-stone-700/80 rounded-2xl shadow-2xl p-5 sm:p-7 flex flex-col space-y-4 text-stone-100 max-h-[92vh] overflow-y-auto">
        {/* Simple, Heartfelt Header without meta distractors */}
        <div className="border-b border-stone-800 pb-2.5">
          <h3 className="font-pixel text-sm sm:text-base text-amber-300 tracking-wide">
            {gate.title}
          </h3>
        </div>

        {/* Narrative Context & Spoken Quote */}
        <div className="space-y-3">
          <p className="text-xs sm:text-sm text-stone-300 font-sans-ui leading-relaxed">
            {gate.context}
          </p>
          <div className="p-3 sm:p-3.5 rounded-xl bg-stone-950/80 border-l-4 border-rose-400 font-serif-story italic text-sm sm:text-base text-stone-200 leading-snug">
            {gate.quote}
          </div>
        </div>

        {/* The 2 Clear, Simple Choices (No distracting subtext) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1">
          {gate.options.slice(0, 2).map((opt, idx) => {
            const isFirst = idx === 0;
            const borderColors = isFirst
              ? 'hover:border-amber-400/90 active:border-amber-400'
              : 'hover:border-rose-400/90 active:border-rose-400';
            const badgeBg = isFirst ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300';

            return (
              <button
                key={idx}
                onClick={() => {
                  sound.playChoiceSelect();
                  onSelectOption(idx);
                }}
                className={`group text-left p-4 rounded-xl bg-stone-800/90 hover:bg-stone-800 border-2 border-stone-700 ${borderColors} transition-all cursor-pointer flex flex-col justify-between space-y-2.5 active:scale-[0.98] focus:outline-none`}
              >
                <div className="flex items-center">
                  <span className={`px-2 py-0.5 rounded ${badgeBg} font-pixel text-[10px] tracking-wider`}>
                    <span className="hidden sm:inline">KEY </span>[{idx + 1}]
                  </span>
                </div>

                <div className="font-serif-story italic text-xs sm:text-sm text-stone-100 group-hover:text-stone-50 leading-relaxed">
                  {opt.quote}
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean subtle hint for laptop & mobile */}
        <div className="text-center text-[10px] text-stone-400 font-sans-ui pt-1">
          <span className="hidden sm:inline">Press <kbd className="px-1.5 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-300 font-mono">1</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-300 font-mono">2</kbd>, or tap an option to choose</span>
          <span className="sm:hidden">Tap an option to choose</span>
        </div>
      </div>
    </div>
  );
};
