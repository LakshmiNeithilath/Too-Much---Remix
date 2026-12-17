/**
 * Birth Screen: Involuntary Character Roulette.
 * "You don't choose who you are born as." -> 80ms rapid spinning -> deceleration -> "This is you."
 */

import React, { useEffect, useState, useRef } from 'react';
import { CharacterProfile } from '../types/game';
import { sound } from '../audio/soundManager';
import { ArrowRight } from 'lucide-react';

interface BirthRouletteProps {
  onComplete: (profile: CharacterProfile) => void;
}

const INDIAN_SKIN_TONES = [
  '#f2c299', // Warm Peach
  '#dca275', // Olive Tan
  '#c98a58', // Dusky Gold
  '#b7774c', // Deep Bronze
  '#7a492a', // Rich Brown
];

const HAIR_STYLES: ('braids' | 'short-crop' | 'high-pony' | 'wavy-bob')[] = [
  'braids',
  'short-crop',
  'high-pony',
  'wavy-bob',
];

const HAIR_COLORS = [
  '#121013', // Deep Black
  '#2f1e16', // Dark Brown
  '#1e1614', // Espresso
];

export const BirthRoulette: React.FC<BirthRouletteProps> = ({ onComplete }) => {
  const [profile, setProfile] = useState<CharacterProfile>({
    skinTone: INDIAN_SKIN_TONES[0],
    hairStyle: 'braids',
    hairColor: HAIR_COLORS[0],
    shirtColor: '#1e3a8a', // School navy pinafore
    pantsColor: '#172554',
    accentColor: '#dc2626', // Red ribbons
  });

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Generate random avatar
  const rollRandomProfile = (): CharacterProfile => {
    const skinTone = INDIAN_SKIN_TONES[Math.floor(Math.random() * INDIAN_SKIN_TONES.length)];
    const hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)];
    const hairColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
    return {
      skinTone,
      hairStyle,
      hairColor,
      shirtColor: '#1e3a8a', // School uniform navy
      pantsColor: '#172554',
      accentColor: '#dc2626',
    };
  };

  useEffect(() => {
    sound.init();

    let timeoutId: number;
    let elapsed = 0;
    let interval = 80;

    const tick = () => {
      elapsed += interval;
      const newProf = rollRandomProfile();
      setProfile(newProf);
      sound.playRouletteTick();

      if (elapsed < 2000) {
        // Fast spinning
        interval = 80;
        timeoutId = window.setTimeout(tick, interval);
      } else if (elapsed < 2800) {
        // Visible deceleration
        interval = 280;
        timeoutId = window.setTimeout(tick, interval);
      } else {
        // Final Lock-in
        const finalProf = rollRandomProfile();
        setProfile(finalProf);
        setIsLocked(true);
        sound.playLockInChime();
      }
    };

    timeoutId = window.setTimeout(tick, interval);
    return () => clearTimeout(timeoutId);
  }, []);

  // Draw avatar on 128x128 pixel canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, 128, 128);

    // Pixel background
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, 128, 128);

    // Warm radial aura
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
    grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Body (School Uniform)
    ctx.fillStyle = profile.shirtColor;
    ctx.fillRect(44, 76, 40, 48);

    // White collar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(54, 76, 20, 10);
    // Red tie
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(62, 82, 4, 18);

    // Backpack straps
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(44, 76, 6, 44);
    ctx.fillRect(78, 76, 6, 44);

    // Head
    ctx.fillStyle = profile.skinTone;
    ctx.fillRect(48, 38, 32, 38);

    // Eyes
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(55, 52, 5, 5);
    ctx.fillRect(68, 52, 5, 5);

    // Gentle smile
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(64, 62, 6, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Hair
    ctx.fillStyle = profile.hairColor;
    if (profile.hairStyle === 'braids') {
      ctx.fillRect(44, 30, 40, 14);
      // Twin Braids
      ctx.fillRect(36, 44, 10, 38);
      ctx.fillRect(82, 44, 10, 38);
      // Red Ribbons
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(36, 68, 10, 5);
      ctx.fillRect(82, 68, 10, 5);
    } else if (profile.hairStyle === 'short-crop') {
      ctx.fillRect(44, 28, 40, 16);
      ctx.fillRect(42, 42, 8, 16);
    } else if (profile.hairStyle === 'high-pony') {
      ctx.fillRect(44, 30, 40, 14);
      ctx.fillRect(32, 26, 16, 28);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(42, 30, 6, 6);
    } else {
      // Wavy bob
      ctx.fillRect(44, 30, 40, 14);
      ctx.fillRect(40, 42, 10, 30);
      ctx.fillRect(78, 42, 10, 30);
    }

    // Border
    ctx.strokeStyle = isLocked ? '#f59e0b' : '#57534e';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);
  }, [profile, isLocked]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-6 bg-stone-950 text-stone-100 scanlines select-none">
      <div className="flex flex-col items-center text-center max-w-md z-10 space-y-6">
        {/* Intro prompt */}
        <p className="font-serif-story italic text-xl sm:text-2xl text-stone-300">
          &ldquo;You don&apos;t choose who you are born as.&rdquo;
        </p>

        {/* 128x128 Pixel Avatar Box */}
        <div className="relative p-2 rounded-xl bg-stone-900 border-2 border-stone-800 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={128}
            height={128}
            className="w-32 h-32 rounded image-rendering-pixelated"
          />
          {!isLocked && (
            <div className="absolute top-2 right-2 flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-pixel text-[8px] animate-spin">
              ●
            </div>
          )}
        </div>

        {/* Lock-In Notice */}
        <div className="min-h-[48px] flex flex-col items-center justify-center">
          {isLocked ? (
            <div className="flex flex-col items-center space-y-1 animate-fade-in">
              <span className="font-pixel text-lg sm:text-xl text-amber-400 font-bold tracking-wider">
                &ldquo;This is you.&rdquo;
              </span>
            </div>
          ) : (
            <span className="text-xs text-stone-500 font-mono tracking-widest animate-pulse">
              [ ALLOTTING EXISTENCE... ]
            </span>
          )}
        </div>

        {/* Action Button */}
        {isLocked && (
          <button
            onClick={() => {
              sound.playJump();
              onComplete(profile);
            }}
            className="px-8 py-3.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-600 text-stone-950 font-pixel text-sm font-bold shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center gap-3 animate-bounce"
          >
            <span>RUN</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        )}
      </div>
    </div>
  );
};
