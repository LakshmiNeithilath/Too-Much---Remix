/**
 * Main Application Component for TOO MUCH (Queer Life – India Edition).
 * Orchestrates retro canvas rendering, game physics loop, calm narrative pacing, and story state.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  GamePhase,
  CharacterProfile,
  PhysicalState,
  Obstacle,
  Pickup,
  ChoiceGate,
  StoryChoiceRecord,
  EncounteredThought,
} from './types/game';
import { CHAPTERS_DATA } from './data/chapters';
import { CanvasRenderer, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, GROUND_Y, PLAYER_X } from './game/canvasRenderer';
import { sound } from './audio/soundManager';
import { TitleScreen } from './components/TitleScreen';
import { PrologueSequence } from './components/PrologueSequence';
import { BirthRoulette } from './components/BirthRoulette';
import { GameHUD } from './components/GameHUD';
import { ChoiceDialog } from './components/ChoiceDialog';
import { EpilogueScreen } from './components/EpilogueScreen';
import { TouchControls } from './components/TouchControls';
import { PauseModal } from './components/PauseModal';
import { RotatePrompt } from './components/RotatePrompt';

export default function App() {
  // Game Flow Phase
  const [phase, setPhase] = useState<GamePhase>('title');
  const [currentChapterIndex, setCurrentChapterIndex] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Pause & Story Memories Journal
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [encounteredThoughts, setEncounteredThoughts] = useState<EncounteredThought[]>([]);

  // Character Profile
  const [character, setCharacter] = useState<CharacterProfile>({
    skinTone: '#f2c299',
    hairStyle: 'braids',
    hairColor: '#121013',
    shirtColor: '#1e3a8a',
    pantsColor: '#172554',
    accentColor: '#dc2626',
  });

  // Physical State (Emotional expression)
  const [physicalState, setPhysicalState] = useState<PhysicalState>({
    mood: 'neutral',
    cloudIntensity: 0.0,
    jitter: false,
    posture: 'upright',
    trail: 'none',
    blush: false,
    stumbleTimer: 0,
    immunityTimer: 0,
    grayscaleTimer: 0,
    backgroundGrayscale: 0.0,
    partnerJoined: false,
    partnerHandHold: 'none',
    speedMultiplier: 1.0,
  });

  // Story Choices History
  const [storyChoices, setStoryChoices] = useState<StoryChoiceRecord[]>([]);
  const [activeChoiceGate, setActiveChoiceGate] = useState<ChoiceGate | null>(null);

  // Active Toast & Thoughts
  const [activeThought, setActiveThought] = useState<string | null>(null);
  const [activePickupToast, setActivePickupToast] = useState<string | null>(null);
  const [pickupToastTimer, setPickupToastTimer] = useState<number>(0);

  // Canvas & Physics Loop Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);

  // Game Loop State Refs (mutable for 60 FPS requestAnimationFrame)
  const distanceRef = useRef<number>(0);
  const playerYRef = useRef<number>(0);
  const playerVyRef = useRef<number>(0);
  const isJumpingRef = useRef<boolean>(false);
  const isDuckingRef = useRef<boolean>(false);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const pickupsRef = useRef<Pickup[]>([]);
  const choiceTriggeredRef = useRef<boolean>(false);
  const triggeredGateIdsRef = useRef<Set<string>>(new Set());
  const blushTimerRef = useRef<number>(0);
  const thoughtTimerRef = useRef<number>(0);
  const jumpBufferTimerRef = useRef<number>(0);
  const joyPauseTimerRef = useRef<number>(0);
  const encounteredDistancesRef = useRef<Set<number>>(new Set());
  const runFrameRef = useRef<number>(0);
  const gameTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const animFrameIdRef = useRef<number>(0);

  // Sync Audio State
  useEffect(() => {
    sound.setEmotionalState(physicalState.mood);
  }, [physicalState.mood]);

  // Initialize Obstacles & Pickups for a Chapter
  const initChapterEntities = useCallback((chapIndex: number) => {
    const chap = CHAPTERS_DATA[chapIndex];
    obstaclesRef.current = chap.obstacles.map((o) => ({ ...o, hit: false }));
    pickupsRef.current = chap.pickups.map((p) => ({ ...p, collected: false }));
    distanceRef.current = 0;
    choiceTriggeredRef.current = false;
    triggeredGateIdsRef.current.clear();
    setActiveChoiceGate(null);
    encounteredDistancesRef.current.clear();
    setEncounteredThoughts([]);
    thoughtTimerRef.current = 0;
    joyPauseTimerRef.current = 0;
    setActiveThought(null);
    setIsPaused(false);
    sound.setMusicChapter(chap.id);
  }, []);

  // Jump Action (fluid leap, breaks out of duck, buffers when close to ground)
  const handleJump = useCallback(() => {
    if (phase !== 'running' || isPaused || joyPauseTimerRef.current > 0) return;
    // If ducking, immediately break out of duck to leap!
    if (isDuckingRef.current) {
      isDuckingRef.current = false;
    }
    // If already in air, buffer jump if descending close to ground
    if (isJumpingRef.current) {
      if (playerYRef.current < 45 && playerVyRef.current < 0) {
        jumpBufferTimerRef.current = 0.2;
      }
      return;
    }
    isJumpingRef.current = true;
    jumpBufferTimerRef.current = 0;
    // Longer, floatier jump arc with generous hang time so player enjoys the leap
    const jumpPower = physicalState.mood === 'anxious' ? 525 : physicalState.mood === 'warm' ? 575 : 555;
    playerVyRef.current = jumpPower;
    sound.playJump();
  }, [phase, isPaused, physicalState.mood]);

  // Duck Action (supports fast-fall in mid-air to rapidly pull down and slide!)
  const handleDuckStart = useCallback(() => {
    if (phase !== 'running' || isPaused || joyPauseTimerRef.current > 0) return;
    if (isJumpingRef.current) {
      // In mid-air: FAST FALL! Pull down sharply so player can quickly duck under upcoming obstacles
      playerVyRef.current = Math.min(-620, playerVyRef.current - 600);
      isDuckingRef.current = true;
      return;
    }
    if (!isDuckingRef.current) {
      sound.playSlide();
    }
    isDuckingRef.current = true;
  }, [phase, isPaused]);

  const handleDuckEnd = useCallback(() => {
    isDuckingRef.current = false;
  }, []);

  // Keyboard Event Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phase === 'running') {
          e.preventDefault();
          setIsPaused((p) => !p);
        }
      } else if (isPaused) {
        if (e.code === 'Space') {
          e.preventDefault();
          setIsPaused(false);
        }
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        handleJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        handleDuckStart();
      } else if (e.code === 'KeyM') {
        const muted = sound.toggleMute();
        setIsMuted(muted);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        handleDuckEnd();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        // Variable jump height: gentle dampening if tapped early, preserving generous airtime
        if (isJumpingRef.current && playerVyRef.current > 260) {
          playerVyRef.current *= 0.8;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, isPaused, handleJump, handleDuckStart, handleDuckEnd]);

  // Main 60 FPS Game Loop
  useEffect(() => {
    if (phase !== 'running') {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new CanvasRenderer(ctx);
    }

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.06, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      const currentChapter = CHAPTERS_DATA[currentChapterIndex];

      // If game is paused, render stationary frame and wait
      if (isPaused) {
        rendererRef.current?.render({
          currentDistance: distanceRef.current,
          chapter: currentChapter,
          character,
          physicalState,
          obstacles: obstaclesRef.current,
          pickups: pickupsRef.current,
          playerY: playerYRef.current,
          isDucking: isDuckingRef.current,
          activeThought,
          thoughtTimer: thoughtTimerRef.current,
          activePickupMessage: activePickupToast,
          pickupMessageTimer: pickupToastTimer,
          isJoySlowdown: joyPauseTimerRef.current > 0,
          runFrame: runFrameRef.current,
          gameTime: gameTimeRef.current,
        });
        animFrameIdRef.current = requestAnimationFrame(loop);
        return;
      }

      gameTimeRef.current += dt;

      // 1. Advance Distance (Normal speed: 280 px/s)
      const baseSpeed = 280;
      let speed = baseSpeed * Math.max(1.0, physicalState.speedMultiplier || 1.0);

      // Joy moment: 1s of pause, then back to normal!
      if (joyPauseTimerRef.current > 0) {
        joyPauseTimerRef.current -= dt;
        speed = 0; // Exactly 1s pause for moment of joy
        // Keep character grounded safely in warm posture during the pause
        playerYRef.current = 0;
        playerVyRef.current = 0;
        isJumpingRef.current = false;
      }

      // No lingering slowdown or cloud drag: running speed returns straight back to normal!

      // Visual stumble timer (purely visual stumble / trip jitter, does NOT drag down running speed)
      if (physicalState.stumbleTimer > 0) {
        setPhysicalState((prev) => ({
          ...prev,
          stumbleTimer: Math.max(0, prev.stumbleTimer - dt),
        }));
      }

      // Immunity timer
      if (physicalState.immunityTimer > 0) {
        setPhysicalState((prev) => ({
          ...prev,
          immunityTimer: Math.max(0, prev.immunityTimer - dt),
        }));
      }

      // Grayscale timer
      if (physicalState.grayscaleTimer > 0) {
        setPhysicalState((prev) => ({
          ...prev,
          grayscaleTimer: Math.max(0, prev.grayscaleTimer - dt),
        }));
      }

      // Background grayscale gradual reduction over time post-hit (~8 seconds to restore)
      if (physicalState.backgroundGrayscale && physicalState.backgroundGrayscale > 0) {
        setPhysicalState((prev) => ({
          ...prev,
          backgroundGrayscale: Math.max(0, (prev.backgroundGrayscale || 0) - 0.04 * dt),
        }));
      }

      // No gate approach deceleration: she continues at full stride until the crossroad triggers!

      distanceRef.current += speed * dt;
      runFrameRef.current += speed * dt * 0.04;

      // Jump buffer decay
      if (jumpBufferTimerRef.current > 0) {
        jumpBufferTimerRef.current -= dt;
      }

      // 2. Player Physics (longer, floatier arc with satisfying hang time)
      if (isJumpingRef.current) {
        playerYRef.current += playerVyRef.current * dt;
        playerVyRef.current -= 840 * dt; // Floatier, longer gravity arc with generous hang time
        if (playerYRef.current <= 0) {
          playerYRef.current = 0;
          playerVyRef.current = 0;
          isJumpingRef.current = false;
          // Execute buffered jump seamlessly if requested before touching ground
          if (jumpBufferTimerRef.current > 0) {
            jumpBufferTimerRef.current = 0;
            handleJump();
          }
        }
      }

      // 3. Collision Detection with Obstacles & Pickups
      const charScreenX = PLAYER_X;
      const charWidth = 24;
      const charHeight = isDuckingRef.current ? 36 : 68;
      const charY = GROUND_Y - playerYRef.current;

      obstaclesRef.current.forEach((obs) => {
        if (obs.hit) return;
        const obsScreenX = obs.x - distanceRef.current + PLAYER_X;
        const isAir = obs.type === 'air';
        const boxW = isAir ? 142 : Math.max(obs.width || 84, 88);
        // Fair runner margins so player doesn't clip on pixel edges
        const hitboxMarginX = isAir ? 18 : 14;

        // Check horizontal overlap with fair runner margins
        if (
          charScreenX + charWidth > obsScreenX + hitboxMarginX &&
          charScreenX < obsScreenX + boxW - hitboxMarginX
        ) {
          // If player currently has invulnerability frames, ignore hit
          if (physicalState.immunityTimer > 0) return;

          if (obs.type === 'ground') {
            // Ground obstacle: jump over (player cleanly clears if jumped above 28px)
            if (playerYRef.current < 28) {
              obs.hit = true;
              sound.playStumble();
              setPhysicalState((prev) => ({
                ...prev,
                stumbleTimer: 0.5,
                immunityTimer: 1.2,
                jitter: true,
                backgroundGrayscale: Math.min(1.0, (prev.backgroundGrayscale || 0) + 0.32),
                mood: prev.mood === 'warm' ? 'neutral' : 'anxious',
                cloudIntensity: Math.min(1, prev.cloudIntensity + 0.2),
              }));
            }
          } else if (obs.type === 'air') {
            // Air obstacle: duck under (overhead barrier at duck clearance)
            // When ducking on ground (head at GROUND_Y - 42): 20px of safe clearance!
            // When standing or jumping into air obstacle: collides
            const isStandingHit = !isDuckingRef.current && playerYRef.current < 34;
            const isJumpingIntoAirObs = isDuckingRef.current && playerYRef.current > 16;
            if (isStandingHit || isJumpingIntoAirObs) {
              obs.hit = true;
              sound.playStumble();
              setPhysicalState((prev) => ({
                ...prev,
                stumbleTimer: 0.5,
                immunityTimer: 1.2,
                jitter: true,
                backgroundGrayscale: Math.min(1.0, (prev.backgroundGrayscale || 0) + 0.32),
                mood: prev.mood === 'warm' ? 'neutral' : 'anxious',
                cloudIntensity: Math.min(1, prev.cloudIntensity + 0.25),
              }));
            }
          }
        }
      });

      // 4. Collision Detection with Pickups (Wins / Joy)
      pickupsRef.current.forEach((p) => {
        if (p.collected) return;
        const pScreenX = p.x - distanceRef.current + PLAYER_X;
        const pScreenY = GROUND_Y - 90 - p.y;

        if (
          charScreenX + charWidth > pScreenX &&
          charScreenX < pScreenX + p.width &&
          charY > pScreenY - 10 &&
          charY - charHeight < pScreenY + p.height + 20
        ) {
          p.collected = true;
          sound.playPickupJoy();
          setActivePickupToast(p.message);
          setPickupToastTimer(3.5);
          joyPauseTimerRef.current = 1.0; // 1s of pause on joy pickup!

          // Ground player cleanly during the 1s pause
          playerYRef.current = 0;
          playerVyRef.current = 0;
          isJumpingRef.current = false;

          // Restore with every joy (immediate fix! Full vibrant color returns)
          setPhysicalState((prev) => ({
            ...prev,
            mood: 'warm',
            cloudIntensity: 0.0,
            backgroundGrayscale: 0.0, // Immediate color restoration!
            jitter: false,
            posture: 'tall',
            speedMultiplier: 1.0, // Normal speed!
            trail: p.kind === 'potted-plant' ? 'hearts' : p.kind === 'sec377' ? 'rainbow' : 'marigold',
            immunityTimer: 4.0,
            partnerJoined: p.kind === 'pinky-promise' || currentChapterIndex === 3 ? true : prev.partnerJoined,
          }));
        }
      });

      // 5. Thought Moments & Inner Monologue (all expressed in the Cloud of Thought)
      // Disappear much slower (9.0s) and spaced out to prevent rapid text boxes
      const currentDist = distanceRef.current;
      currentChapter.thoughts.forEach((t) => {
        if (
          currentDist >= t.atDistance &&
          currentDist <= t.atDistance + 140 &&
          !encounteredDistancesRef.current.has(t.atDistance)
        ) {
          encounteredDistancesRef.current.add(t.atDistance);
          setActiveThought(t.text);
          thoughtTimerRef.current = Math.max(9.0, t.duration || 8.5);
          setEncounteredThoughts((prev) => [
            ...prev,
            { text: t.text, atDistance: t.atDistance, triggerBlush: t.triggerBlush },
          ]);
          if (t.triggerBlush && blushTimerRef.current <= 0) {
            blushTimerRef.current = 6.0;
            setPhysicalState((prev) => ({ ...prev, blush: true }));
          }
        }
      });

      // Obstacle connected thoughts: only trigger if previous thought has finished reading
      // This strictly prevents text boxes from cutting each other off or being too frequent!
      obstaclesRef.current.forEach((obs) => {
        if (
          obs.connectedThought &&
          currentDist >= obs.x - 140 &&
          currentDist <= obs.x + 80 &&
          !encounteredDistancesRef.current.has(obs.x)
        ) {
          if (thoughtTimerRef.current <= 1.0) {
            encounteredDistancesRef.current.add(obs.x);
            setActiveThought(obs.connectedThought);
            thoughtTimerRef.current = 7.5;
            setEncounteredThoughts((prev) => [
              ...prev,
              { text: obs.connectedThought!, atDistance: obs.x },
            ]);
          }
        }
      });

      // Thought timer decay
      if (thoughtTimerRef.current > 0) {
        thoughtTimerRef.current -= dt;
        if (thoughtTimerRef.current <= 0) {
          setActiveThought(null);
        }
      }

      // Handle blush timer decay
      if (blushTimerRef.current > 0) {
        blushTimerRef.current -= dt;
        if (blushTimerRef.current <= 0) {
          setPhysicalState((prev) => ({ ...prev, blush: false }));
        }
      }

      // Handle toast timer decay
      if (pickupToastTimer > 0) {
        setPickupToastTimer((t) => Math.max(0, t - dt));
      } else if (activePickupToast) {
        setActivePickupToast(null);
      }

      // 6. Check Narrative Choice Gates (Supports multiple choice crossroads per chapter)
      const gates = currentChapter.choiceGates && currentChapter.choiceGates.length > 0
        ? currentChapter.choiceGates
        : [currentChapter.choiceGate];
      const pendingGate = gates.find(
        (g) => !triggeredGateIdsRef.current.has(g.id) && distanceRef.current >= g.triggerDistance
      );
      if (pendingGate) {
        triggeredGateIdsRef.current.add(pendingGate.id);
        setActiveChoiceGate(pendingGate);
        setPhase('choice');
        sound.playChoiceSelect();
        return;
      }

      // 7. Check Chapter Finish
      if (distanceRef.current >= currentChapter.totalDistance) {
        if (currentChapterIndex < CHAPTERS_DATA.length - 1) {
          const nextIdx = currentChapterIndex + 1;
          setCurrentChapterIndex(nextIdx);
          initChapterEntities(nextIdx);
          setCharacter((prev) => ({
            ...prev,
            shirtColor: nextIdx === 1 ? '#b45309' : nextIdx === 2 ? '#334155' : '#7c3aed',
            hairStyle: nextIdx === 1 ? 'bun' : prev.hairStyle,
          }));
        } else {
          sound.playCheer();
          setPhase('epilogue');
          return;
        }
      }

      // 8. Render Frame
      rendererRef.current?.render({
        currentDistance: distanceRef.current,
        chapter: currentChapter,
        character,
        physicalState,
        obstacles: obstaclesRef.current,
        pickups: pickupsRef.current,
        playerY: playerYRef.current,
        isDucking: isDuckingRef.current,
        activeThought,
        thoughtTimer: thoughtTimerRef.current,
        activePickupMessage: activePickupToast,
        pickupMessageTimer: pickupToastTimer,
        isJoySlowdown: joyPauseTimerRef.current > 0,
        runFrame: runFrameRef.current,
        gameTime: gameTimeRef.current,
      });

      animFrameIdRef.current = requestAnimationFrame(loop);
    };

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    };
  }, [
    phase,
    isPaused,
    currentChapterIndex,
    character,
    physicalState,
    activeThought,
    activePickupToast,
    pickupToastTimer,
    activeChoiceGate,
    initChapterEntities,
  ]);

  // Choice Selection Handler
  const handleSelectChoice = (optionIndex: number) => {
    const chapter = CHAPTERS_DATA[currentChapterIndex];
    const gate = activeChoiceGate || chapter.choiceGate;
    const option = gate.options[optionIndex];
    if (!option) return;

    setStoryChoices((prev) => [
      ...prev,
      {
        chapterIndex: chapter.id,
        chapterTitle: chapter.title,
        gateTitle: gate.title,
        chosenOptionIndex: optionIndex,
        chosenLabel: option.label,
        chosenQuote: option.quote,
        consequence: option.consequenceSummary,
      },
    ]);

    const out = option.outcomePhysical;
    setPhysicalState((prev) => ({
      ...prev,
      mood: out.mood,
      cloudIntensity: out.cloudIntensity,
      jitter: out.jitter,
      posture: out.posture,
      speedMultiplier: Math.max(1.0, out.speedMultiplier || 1.0),
      grayscaleTimer: out.grayscaleTimer ?? prev.grayscaleTimer,
      trail: out.trail ?? prev.trail,
      partnerHandHold: out.partnerHandHold ?? prev.partnerHandHold,
      partnerJoined: out.partnerJoined ?? (out.partnerHandHold ? true : prev.partnerJoined),
    }));

    if (out.customThought) {
      setActiveThought(out.customThought);
      thoughtTimerRef.current = 9.0; // Slower disappearance for reflection
      setEncounteredThoughts((prev) => [
        ...prev,
        { text: out.customThought, atDistance: distanceRef.current },
      ]);
    }

    setActiveChoiceGate(null);
    setPhase('running');
  };

  // Toggle Mute
  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  // Start after Birth Roulette
  const handleBirthComplete = (profile: CharacterProfile) => {
    setCharacter(profile);
    initChapterEntities(0);
    sound.startMusic(1);
    setPhase('running');
  };

  // Replay Full Story
  const handleRestartFull = () => {
    setStoryChoices([]);
    setCurrentChapterIndex(0);
    initChapterEntities(0);
    setPhysicalState({
      mood: 'neutral',
      cloudIntensity: 0.0,
      jitter: false,
      posture: 'upright',
      trail: 'none',
      blush: false,
      stumbleTimer: 0,
      immunityTimer: 0,
      grayscaleTimer: 0,
      partnerJoined: false,
      partnerHandHold: 'none',
      speedMultiplier: 1.0,
    });
    setPhase('title');
  };

  // Replay Specific Chapter
  const handleSelectChapter = (chapterId: number) => {
    const idx = chapterId - 1;
    setCurrentChapterIndex(idx);
    initChapterEntities(idx);
    setPhysicalState({
      mood: 'neutral',
      cloudIntensity: 0.0,
      jitter: false,
      posture: 'upright',
      trail: 'none',
      blush: false,
      stumbleTimer: 0,
      immunityTimer: 0,
      grayscaleTimer: 0,
      partnerJoined: chapterId === 4,
      partnerHandHold: chapterId === 4 ? 'pinky' : 'none',
      speedMultiplier: 1.0,
    });
    sound.startMusic(chapterId);
    setPhase('running');
  };

  return (
    <main className="relative w-screen h-screen flex items-center justify-center bg-stone-950 overflow-hidden font-sans-ui select-none">
      {/* Mobile Orientation Detector & Landscape Prompt */}
      <RotatePrompt />

      {/* Responsive Aspect Ratio Game Container (fills horizontal screen on mobile) */}
      <div className="relative w-full h-full sm:h-auto max-w-6xl aspect-video max-h-screen sm:max-h-[96vh] bg-stone-950 flex items-center justify-center shadow-2xl overflow-hidden sm:rounded-xl border border-stone-800">
        {/* Title Screen */}
        {phase === 'title' && (
          <TitleScreen
            onStart={() => setPhase('prologue')}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* Prologue Sequence */}
        {phase === 'prologue' && (
          <PrologueSequence onComplete={() => setPhase('birth')} />
        )}

        {/* Birth Roulette */}
        {phase === 'birth' && (
          <BirthRoulette onComplete={handleBirthComplete} />
        )}

        {/* Running & Choice Canvas Stage */}
        {(phase === 'running' || phase === 'choice') && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* HTML5 Canvas */}
            <canvas
              ref={canvasRef}
              width={VIRTUAL_WIDTH}
              height={VIRTUAL_HEIGHT}
              className="w-full h-full object-contain image-rendering-pixelated"
            />

            {/* In-Game HUD with Pause */}
            <GameHUD
              chapter={CHAPTERS_DATA[currentChapterIndex]}
              distance={distanceRef.current}
              physicalState={physicalState}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onOpenPause={() => setIsPaused(true)}
            />

            {/* Subtle Laptop Keyboard Controls Reminder (non-intrusive) */}
            <div className="hidden md:flex items-center gap-2.5 absolute bottom-2.5 left-4 pointer-events-none text-[10px] text-stone-400 font-sans-ui bg-stone-900/70 backdrop-blur-xs px-2.5 py-1 rounded-md border border-stone-800/80 z-20 select-none">
              <span><kbd className="px-1 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-300 font-mono text-[9px]">SPACE</kbd> Jump</span>
              <span className="text-stone-600">·</span>
              <span><kbd className="px-1 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-300 font-mono text-[9px]">↓</kbd> Duck</span>
              <span className="text-stone-600">·</span>
              <span><kbd className="px-1 py-0.5 rounded bg-stone-800 border border-stone-700 text-stone-300 font-mono text-[9px]">P</kbd> Pause</span>
            </div>

            {/* Mobile Touch Controls */}
            <TouchControls
              onJumpStart={handleJump}
              onDuckStart={handleDuckStart}
              onDuckEnd={handleDuckEnd}
            />

            {/* Choice Gate Overlay */}
            {phase === 'choice' && (
              <ChoiceDialog
                gate={activeChoiceGate || CHAPTERS_DATA[currentChapterIndex].choiceGate}
                onSelectOption={handleSelectChoice}
              />
            )}

            {/* Pause & Memory Journal Modal */}
            <PauseModal
              isOpen={isPaused}
              chapter={CHAPTERS_DATA[currentChapterIndex]}
              distance={distanceRef.current}
              encounteredThoughts={encounteredThoughts}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onResume={() => setIsPaused(false)}
              onRestartChapter={() => handleSelectChapter(currentChapterIndex + 1)}
            />
          </div>
        )}

        {/* Epilogue Screen */}
        {phase === 'epilogue' && (
          <EpilogueScreen
            choices={storyChoices}
            onRestart={handleRestartFull}
            onSelectChapter={handleSelectChapter}
          />
        )}
      </div>
    </main>
  );
}
