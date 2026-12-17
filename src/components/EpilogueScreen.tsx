/**
 * Epilogue Screen for TOO MUCH.
 * Replaces recap tables with a heartfelt, simple Call to Action.
 * Inspires players to bring kindness, allyship, and solidarity into real-world everyday spaces.
 * Optimized for both laptop and mobile.
 */

import React, { useState } from 'react';
import { RotateCcw, Heart, Share2, Check, MessageCircle, ShieldCheck, Compass } from 'lucide-react';
import { StoryChoiceRecord } from '../types/game';
import { sound } from '../audio/soundManager';

interface EpilogueScreenProps {
  choices?: StoryChoiceRecord[];
  onRestart: () => void;
  onSelectChapter: (chapterId: number) => void;
}

export const EpilogueScreen: React.FC<EpilogueScreenProps> = ({
  onRestart,
  onSelectChapter,
}) => {
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [selectedPledge, setSelectedPledge] = useState<string | null>(null);

  const sampleFriendMessage =
    "Thinking of you today. So glad you are in my life, just as you are. 💛";

  const handleCopyMessage = async () => {
    sound.playChoiceSelect();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(sampleFriendMessage);
      }
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 3000);
    } catch {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 3000);
    }
  };

  const pledges = [
    {
      id: 'speak',
      icon: ShieldCheck,
      text: 'I will speak up when someone makes a casual joke at school or work.',
    },
    {
      id: 'friend',
      icon: MessageCircle,
      text: 'I will check in on friends who might be feeling quiet or unseen.',
    },
    {
      id: 'gentle',
      icon: Heart,
      text: 'I will be gentler with myself and proud of how far I have come.',
    },
  ];

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-4 sm:p-7 bg-stone-950 text-stone-100 scanlines overflow-y-auto select-none">
      {/* Background ambient warm gradient */}
      <div className="absolute inset-0 bg-radial from-rose-950/20 via-stone-950/80 to-stone-950 pointer-events-none" />

      {/* Main Affirmation & Title */}
      <div className="flex flex-col items-center text-center max-w-xl z-10 pt-2 sm:pt-4 pb-4 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-sans-ui">
          <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
          <span>You Reached The Open Daylight</span>
        </div>

        <h2 className="font-pixel text-xl sm:text-3xl text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-rose-300 to-purple-300 leading-tight">
          &ldquo;Who decided it was too much?&rdquo;
        </h2>

        <p className="font-serif-story italic text-base sm:text-xl text-stone-200 leading-relaxed">
          &ldquo;We have always been here. And we belong.&rdquo;
        </p>

        <p className="text-xs sm:text-sm text-stone-300 font-sans-ui max-w-lg leading-relaxed">
          The hardest part of growing up queer isn&apos;t who you love—it&apos;s the casual silence in rooms where you should have felt safe. Change happens when we refuse to let those small moments go unnoticed.
        </p>
      </div>

      {/* Simple Call to Action Cards (No recap tables) */}
      <div className="w-full max-w-xl grid grid-cols-1 gap-3.5 z-10 mb-4">
        {/* Action 1: Reach out to a friend */}
        <div className="p-4 rounded-xl bg-stone-900/90 border border-stone-800 hover:border-amber-500/40 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-pixel text-amber-300">
              <MessageCircle className="w-4 h-4 text-amber-400" />
              <span>1. REACH OUT TO A FRIEND</span>
            </div>
            <p className="text-xs text-stone-300 font-sans-ui leading-relaxed">
              Send a warm, unprompted note to someone who might need to know they matter today.
            </p>
          </div>
          <button
            onClick={handleCopyMessage}
            className="w-full sm:w-auto shrink-0 px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-sans-ui font-medium flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            {copiedMessage ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Message Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Copy Note</span>
              </>
            )}
          </button>
        </div>

        {/* Action 2: Stand up in small rooms */}
        <div className="p-4 rounded-xl bg-stone-900/90 border border-stone-800 hover:border-rose-500/40 transition-colors space-y-1.5 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-pixel text-rose-300">
            <ShieldCheck className="w-4 h-4 text-rose-400" />
            <span>2. SPEAK UP IN EVERYDAY ROOMS</span>
          </div>
          <p className="text-xs text-stone-300 font-sans-ui leading-relaxed">
            When someone uses &ldquo;gay&rdquo; as a lazy insult or laughs at a casual joke in class or at work, a quiet, direct pause is enough: <em className="text-stone-200">&ldquo;Hey, that&apos;s not funny.&rdquo;</em> You make that space safer for someone you might not even know is listening.
          </p>
        </div>

        {/* Action 3: Interactive Promise to Keep */}
        <div className="p-4 rounded-xl bg-stone-900/90 border border-stone-800 space-y-2.5 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-pixel text-purple-300">
            <Compass className="w-4 h-4 text-purple-400" />
            <span>3. CHOOSE A PROMISE TO CARRY FORWARD</span>
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1">
            {pledges.map((p) => {
              const isSelected = selectedPledge === p.id;
              const Icon = p.icon;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    sound.playChoiceSelect();
                    setSelectedPledge(p.id);
                  }}
                  className={`text-left p-2.5 rounded-lg border text-xs font-sans-ui transition-all flex items-center gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-purple-950/60 border-purple-400 text-purple-200 shadow-sm'
                      : 'bg-stone-950/60 border-stone-800 hover:border-stone-700 text-stone-300'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-purple-300' : 'text-stone-400'
                    }`}
                  />
                  <span className="leading-snug">{p.text}</span>
                  {isSelected && (
                    <span className="ml-auto text-[10px] font-pixel text-purple-300 shrink-0">
                      SAVED
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedPledge && (
            <p className="text-[11px] font-serif-story italic text-purple-200/90 text-center pt-1 animate-fade-in">
              &ldquo;Carried forward with you today.&rdquo;
            </p>
          )}
        </div>
      </div>

      {/* Replay Controls & Chapter Quick Nav */}
      <div className="w-full max-w-xl flex flex-col sm:flex-row items-center justify-between gap-3 z-10 pb-2">
        <div className="flex items-center gap-1.5 text-xs text-stone-400 font-pixel">
          <span className="text-[10px]">REPLAY CHAPTER:</span>
          {[1, 2, 3, 4].map((ch) => (
            <button
              key={ch}
              onClick={() => {
                sound.playChoiceSelect();
                onSelectChapter(ch);
              }}
              className="w-7 h-7 rounded bg-stone-800 hover:bg-amber-400 hover:text-stone-950 font-bold transition cursor-pointer flex items-center justify-center border border-stone-700 text-xs"
              title={`Replay Chapter ${ch}`}
            >
              {ch}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            sound.playChoiceSelect();
            onRestart();
          }}
          className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-600 text-stone-950 font-pixel text-xs font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>PLAY FULL STORY AGAIN</span>
        </button>

        {/* Super tiny permanent watermark */}
        <div className="text-center pt-1 text-[9px] text-stone-600 font-sans tracking-widest select-none">
          Lakshmi Neithilath
        </div>
      </div>

      {/* Super tiny permanent watermark fixed bottom */}
      <div className="absolute bottom-1.5 right-3 pointer-events-none text-[8px] text-stone-600/60 font-sans tracking-widest select-none z-30">
        Lakshmi Neithilath
      </div>
    </div>
  );
};
