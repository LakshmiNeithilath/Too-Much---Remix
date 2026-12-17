/**
 * Type definitions for TOO MUCH (Queer Life – India Edition)
 * Grounded in the user's authentic handwritten storyboard and game design sheets.
 */

export type GamePhase =
  | 'title'
  | 'prologue'
  | 'birth'
  | 'running'
  | 'choice'
  | 'epilogue';

export type PaceMode = 'story' | 'classic';

export interface EncounteredThought {
  text: string;
  atDistance: number;
  triggerBlush?: boolean;
}

export type MoodState = 'anxious' | 'neutral' | 'warm';

export interface CharacterProfile {
  skinTone: string;
  hairStyle: 'short-crop' | 'high-pony' | 'wavy-bob' | 'braids' | 'bun';
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
  name?: string;
}

export interface PhysicalState {
  mood: MoodState;
  cloudIntensity: number; // 0 to 1 (overhead scribbled storm cloud)
  jitter: boolean; // ±2px sprite adrenaline shake
  posture: 'hunched' | 'upright' | 'tall';
  trail: 'none' | 'marigold' | 'rainbow' | 'hearts';
  blush: boolean; // red cheeks when passing the crush
  stumbleTimer: number; // seconds remaining in stumble recovery
  immunityTimer: number; // seconds of obstacle immunity
  grayscaleTimer: number; // seconds of grayscale overlay remaining
  backgroundGrayscale?: number; // 0.0 (full vibrant color) to 1.0 (heavy grayscale)
  partnerJoined: boolean; // Rohini running together
  partnerHandHold: 'pinky' | 'both' | 'none';
  speedMultiplier: number;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'ground' | 'air'; // ground = jump over (J), air = duck under (D)
  kind: string;
  label?: string;
  text?: string;
  plotWord?: string; // Punchy single plot word (e.g. 'RULES', 'WHISPERS', 'CURFEW')
  shape?: string; // Thematic visual shape ('desk' | 'hostel-gate' | 'whisper' | 'tv' | 'barricade' | etc.)
  connectedThought?: string;
  hit: boolean;
}

export interface Pickup {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: string; // 'potted-plant' | 'bus-seat' | 'english-essay' | 'tv-representation' | 'birthday-gift' | 'poster-kiss' | 'chai' | 'thesis' | 'apartment-key' | 'sec377'
  label: string;
  message: string;
  collected: boolean;
}

export interface ChoiceOption {
  key: '1' | '2';
  label: string;
  quote: string;
  consequenceSummary: string;
  dialogueResponse: string;
  outcomePhysical: {
    mood: MoodState;
    cloudIntensity: number;
    jitter: boolean;
    posture: 'hunched' | 'upright' | 'tall';
    speedMultiplier: number;
    grayscaleTimer?: number;
    spawnExtraWhispers?: boolean;
    trail?: 'none' | 'marigold' | 'rainbow' | 'hearts';
    partnerHandHold?: 'pinky' | 'both' | 'none';
    partnerJoined?: boolean;
    customThought: string;
  };
}

export interface ChoiceGate {
  id: string;
  chapterIndex: number;
  triggerDistance: number;
  title: string;
  location: string;
  context: string;
  speaker: string;
  quote: string;
  options: ChoiceOption[];
}

export interface ThoughtMoment {
  atDistance: number;
  text: string;
  duration: number; // seconds
  triggerBlush?: boolean;
}

export interface ChapterConfig {
  id: number;
  numberRoman: string;
  title: string;
  subtitle: string;
  era: string;
  outfitDescription: string;
  palette: {
    skyTop: string;
    skyBottom: string;
    horizon: string;
    ground: string;
    track: string;
    accent: string;
  };
  totalDistance: number;
  choiceGate: ChoiceGate;
  choiceGates?: ChoiceGate[];
  obstacles: Omit<Obstacle, 'hit'>[];
  pickups: Omit<Pickup, 'collected'>[];
  thoughts: ThoughtMoment[];
}

export interface StoryChoiceRecord {
  chapterIndex: number;
  chapterTitle: string;
  gateTitle?: string;
  chosenOptionIndex: number;
  chosenLabel: string;
  chosenQuote: string;
  consequence: string;
}
