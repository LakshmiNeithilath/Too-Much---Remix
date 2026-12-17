/**
 * Mobile / Touch on-screen control overlays.
 * Responsive for mobile phones in horizontal (landscape) and touch tablets.
 */

import React, { useState, useEffect } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';

interface TouchControlsProps {
  onJumpStart: () => void;
  onDuckStart: () => void;
  onDuckEnd: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onJumpStart,
  onDuckStart,
  onDuckEnd,
}) => {
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  useEffect(() => {
    const hasTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    setIsTouchDevice(hasTouch);
  }, []);

  // Only render on touch-capable mobile/tablet devices
  if (!isTouchDevice) {
    return null;
  }

  return (
    <div
      className="absolute inset-x-0 bottom-2 flex items-center justify-between pointer-events-none z-30 select-none touch-none"
      style={{
        paddingLeft: 'max(16px, env(safe-area-inset-left, 16px))',
        paddingRight: 'max(16px, env(safe-area-inset-right, 16px))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))',
      }}
    >
      {/* Duck Button (Left Thumb) */}
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          onDuckStart();
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          onDuckEnd();
        }}
        onMouseDown={onDuckStart}
        onMouseUp={onDuckEnd}
        className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-stone-900/90 backdrop-blur-md border-2 border-stone-700/90 active:bg-rose-950/90 active:border-rose-400 shadow-2xl flex flex-col items-center justify-center gap-0.5 text-stone-200 active:scale-90 transition-transform cursor-pointer"
        aria-label="Duck under overhead obstacles"
      >
        <ArrowDown className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3] text-rose-400" />
        <span className="font-pixel text-[8px] sm:text-[9px] tracking-wider text-stone-200 font-bold">DUCK</span>
      </button>

      {/* Jump Button (Right Thumb) */}
      <button
        type="button"
        onTouchStart={(e) => {
          e.preventDefault();
          onJumpStart();
        }}
        onMouseDown={onJumpStart}
        className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-stone-900/90 backdrop-blur-md border-2 border-stone-700/90 active:bg-amber-950/90 active:border-amber-400 shadow-2xl flex flex-col items-center justify-center gap-0.5 text-stone-200 active:scale-90 transition-transform cursor-pointer"
        aria-label="Jump over ground obstacles"
      >
        <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3] text-amber-400" />
        <span className="font-pixel text-[8px] sm:text-[9px] tracking-wider text-stone-200 font-bold">JUMP</span>
      </button>
    </div>
  );
};
