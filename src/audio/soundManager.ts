/**
 * Web Audio API synthesizer for retro chiptune sound effects & adaptive musical score.
 * Fully procedural with no external asset dependencies.
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private currentChapter: number = 1;
  private musicInterval: number | null = null;
  private heartbeatInterval: number | null = null;
  private stepIndex: number = 0;
  private isPlayingMusic: boolean = false;
  private emotionalState: 'anxious' | 'neutral' | 'warm' = 'neutral';

  constructor() {
    // AudioContext will be initialized on first user gesture
  }

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.setValueAtTime(3200, this.ctx.currentTime);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

      this.musicGain.connect(this.musicFilter);
      this.musicFilter.connect(this.masterGain);

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.5, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setEmotionalState(state: 'anxious' | 'neutral' | 'warm') {
    this.emotionalState = state;
    if (!this.ctx || !this.musicFilter) return;

    const t = this.ctx.currentTime;
    if (state === 'anxious') {
      // Muffle high frequencies severely (low-pass filter ~400Hz)
      this.musicFilter.frequency.setTargetAtTime(420, t, 0.4);
      this.startHeartbeat();
    } else if (state === 'warm') {
      // Crisp, wide-open highs (~8000Hz)
      this.musicFilter.frequency.setTargetAtTime(8000, t, 0.3);
      this.stopHeartbeat();
    } else {
      // Neutral (~3200Hz)
      this.musicFilter.frequency.setTargetAtTime(3200, t, 0.3);
      this.stopHeartbeat();
    }
  }

  // SOUND EFFECTS

  public playStampHit() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    // Deep percussive kick
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.35);

    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.4);

    // Crackle noise burst for impact
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.03));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(800, t);
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain!);
    noise.start(t);
  }

  public playRouletteTick() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600 + Math.random() * 300, t);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playLockInChime() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const t = this.ctx!.currentTime + idx * 0.07;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playJump() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.18);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playSlide() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.25);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playPickupJoy() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    // Sparkling warm pentatonic arpeggio
    const freqs = [440, 554.37, 659.25, 830.61, 1108.73];
    freqs.forEach((freq, idx) => {
      const t = this.ctx!.currentTime + idx * 0.05;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playStumble() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.linearRampToValueAtTime(90, t + 0.2);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public playChoiceSelect() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const notes = [440, 880];
    notes.forEach((freq, idx) => {
      const t = this.ctx!.currentTime + idx * 0.08;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playCheer() {
    this.init();
    if (!this.ctx || this.isMuted) return;

    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, idx) => {
      const t = this.ctx!.currentTime + idx * 0.1;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  private startHeartbeat() {
    if (this.heartbeatInterval) return;
    this.heartbeatInterval = window.setInterval(() => {
      if (!this.ctx || this.isMuted || this.emotionalState !== 'anxious') return;
      const t = this.ctx.currentTime;
      // Lub
      const o1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(65, t);
      o1.frequency.exponentialRampToValueAtTime(38, t + 0.12);
      g1.gain.setValueAtTime(0.4, t);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o1.connect(g1);
      g1.connect(this.masterGain!);
      o1.start(t);
      o1.stop(t + 0.16);

      // Dub
      const o2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(55, t + 0.18);
      o2.frequency.exponentialRampToValueAtTime(32, t + 0.3);
      g2.gain.setValueAtTime(0.3, t + 0.18);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o2.connect(g2);
      g2.connect(this.masterGain!);
      o2.start(t + 0.18);
      o2.stop(t + 0.34);
    }, 1100);
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // MUSIC ENGINE (Adaptive Procedural Retro Track)
  public startMusic(chapter: number = 1) {
    this.init();
    this.currentChapter = chapter;
    this.isPlayingMusic = true;
    this.stepIndex = 0;

    if (this.musicInterval) {
      clearInterval(this.musicInterval);
    }

    const stepMs = 210; // tempo ~142 bpm
    this.musicInterval = window.setInterval(() => {
      if (!this.isPlayingMusic || !this.ctx || this.isMuted) return;
      this.tickMusicStep();
    }, stepMs);
  }

  public setMusicChapter(chapter: number) {
    this.currentChapter = chapter;
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.stopHeartbeat();
  }

  private tickMusicStep() {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const step = this.stepIndex % 16;
    this.stepIndex++;

    // Base pitch roots per chapter
    // Ch1: D Major (Nostalgic, gentle school)
    // Ch2: A Minor / C Major (Indie campus youth)
    // Ch3: F# Minor (Moody corporate routine)
    // Ch4: G Major / D Major (Anthemic celebration)
    let leadFreq: number | null = null;
    let bassFreq: number | null = null;

    if (this.currentChapter === 1) {
      // D, F#, A, B, A, F#, E, D
      const melody = [293.66, null, 369.99, null, 440.0, 493.88, 440.0, null, 369.99, null, 329.63, null, 293.66, 329.63, 369.99, null];
      const bass = [146.83, null, 146.83, null, 185.0, null, 185.0, null, 220.0, null, 220.0, null, 196.0, null, 146.83, null];
      leadFreq = melody[step];
      bassFreq = bass[step];
    } else if (this.currentChapter === 2) {
      // Am to F
      const melody = [440.0, null, 523.25, 659.25, null, 587.33, 523.25, null, 349.23, null, 440.0, 523.25, null, 440.0, 392.0, null];
      const bass = [110.0, null, 110.0, null, 130.81, null, 130.81, null, 87.31, null, 87.31, null, 98.0, null, 110.0, null];
      leadFreq = melody[step];
      bassFreq = bass[step];
    } else if (this.currentChapter === 3) {
      // F#m subtle, rhythm driven
      const melody = [369.99, null, null, 440.0, null, 369.99, null, 329.63, null, null, 369.99, 440.0, null, 493.88, 440.0, null];
      const bass = [92.5, null, 92.5, null, 110.0, null, 110.0, null, 82.41, null, 82.41, null, 92.5, null, 92.5, null];
      leadFreq = melody[step];
      bassFreq = bass[step];
    } else {
      // Ch4: Pride March - energetic, rhythmic dholak-like syncopation
      const melody = [587.33, 659.25, 783.99, null, 880.0, null, 783.99, 659.25, 783.99, null, 880.0, 987.77, 1046.5, null, 880.0, 783.99];
      const bass = [146.83, null, 196.0, 146.83, 220.0, null, 196.0, null, 146.83, 146.83, 196.0, null, 220.0, null, 196.0, 146.83];
      leadFreq = melody[step];
      bassFreq = bass[step];
    }

    // Play Bass
    if (bassFreq) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(bassFreq, t);
      bGain.gain.setValueAtTime(0.18, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      bOsc.connect(bGain);
      bGain.connect(this.musicGain);
      bOsc.start(t);
      bOsc.stop(t + 0.19);
    }

    // Play Lead Melody
    if (leadFreq) {
      const lOsc = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lOsc.type = this.currentChapter === 4 ? 'sawtooth' : 'square';
      lOsc.frequency.setValueAtTime(leadFreq, t);

      lGain.gain.setValueAtTime(0.12, t);
      lGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

      lOsc.connect(lGain);
      lGain.connect(this.musicGain);
      lOsc.start(t);
      lOsc.stop(t + 0.18);
    }

    // Warm state extra bell shimmer
    if (this.emotionalState === 'warm' && step % 4 === 0) {
      const sOsc = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sOsc.type = 'sine';
      sOsc.frequency.setValueAtTime(1174.66, t); // D6
      sGain.gain.setValueAtTime(0.08, t);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      sOsc.connect(sGain);
      sGain.connect(this.musicGain);
      sOsc.start(t);
      sOsc.stop(t + 0.36);
    }
  }
}

export const sound = new SoundManager();
