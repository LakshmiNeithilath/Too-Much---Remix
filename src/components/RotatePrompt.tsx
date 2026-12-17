/**
 * RotatePrompt Component
 * Detects mobile / touch devices in portrait orientation and prompts the user
 * to rotate horizontally to landscape mode for the best retro runner experience.
 */

import React, { useState, useEffect } from 'react';
import { Smartphone, RotateCw, Maximize2 } from 'lucide-react';

export const RotatePrompt: React.FC = () => {
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(false);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    const checkOrientation = () => {
      // Check if touch device / mobile user agent
      const isTouch =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window ||
          navigator.maxTouchPoints > 0 ||
          /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));

      // Check portrait: height is greater than width
      const isPortrait = window.innerHeight > window.innerWidth;

      // Also check if screen width in portrait is mobile/tablet scale (< 900px)
      const isMobileSize = window.innerWidth <= 900;

      setIsPortraitMobile(isTouch && isPortrait && isMobileSize);
    };

    checkOrientation();

    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    if (window.screen?.orientation) {
      window.screen.orientation.addEventListener('change', checkOrientation);
    }

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      if (window.screen?.orientation) {
        window.screen.orientation.removeEventListener('change', checkOrientation);
      }
    };
  }, []);

  // Request fullscreen and attempt orientation lock if supported
  const handleRequestLandscape = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      // Attempt screen orientation lock if available in browser
      if (window.screen?.orientation) {
        await (window.screen.orientation as { lock?: (o: string) => Promise<void> }).lock?.('landscape')?.catch(() => {});
      }
    } catch {
      // Fallback: user will simply physically turn device
    }
  };

  if (!isPortraitMobile || dismissed) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/96 backdrop-blur-md flex flex-col items-center justify-center p-6 text-stone-100 select-none animate-fade-in">
      <div className="relative max-w-sm w-full flex flex-col items-center text-center p-6 rounded-2xl bg-stone-900/90 border border-stone-800 shadow-2xl">
        {/* Animated Phone Rotation Graphic */}
        <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-500/10 animate-ping opacity-60" />
          <div className="relative w-20 h-20 rounded-full bg-stone-800 border border-stone-700 flex items-center justify-center shadow-inner">
            <Smartphone className="w-10 h-10 text-amber-400 transform animate-[spin_3s_ease-in-out_infinite]" />
            <RotateCw className="w-5 h-5 text-rose-400 absolute top-1 right-1 animate-spin" />
          </div>
        </div>

        {/* Heading */}
        <h2 className="font-pixel text-base sm:text-lg text-amber-300 tracking-wide mb-3 leading-snug">
          ROTATE TO HORIZONTAL
        </h2>

        {/* Explanation */}
        <p className="text-xs text-stone-300 font-sans-ui leading-relaxed mb-6">
          This runner is designed to be played in landscape mode. Please turn your phone sideways to begin your journey.
        </p>

        {/* Action Button: Fullscreen / Turn Sideways */}
        <div className="w-full space-y-2.5">
          <button
            onClick={handleRequestLandscape}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-stone-950 font-pixel text-xs font-bold tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
            <span>PLAY FULLSCREEN HORIZONTAL</span>
          </button>

          {/* Dismiss button to allow portrait preview if needed */}
          <button
            onClick={() => setDismissed(true)}
            className="w-full py-2 text-[11px] text-stone-500 hover:text-stone-300 transition-colors cursor-pointer"
          >
            Continue in portrait anyway
          </button>
        </div>
      </div>
    </div>
  );
};
