/**
 * HTML5 2D Canvas Renderer for TOO MUCH (Queer Life – India Edition).
 * Pixel-art procedural rendering on a fixed virtual 960x540 canvas.
 */

import { CharacterProfile, PhysicalState, Obstacle, Pickup, ChapterConfig } from '../types/game';

export interface RenderState {
  currentDistance: number;
  chapter: ChapterConfig;
  character: CharacterProfile;
  physicalState: PhysicalState;
  obstacles: Obstacle[];
  pickups: Pickup[];
  playerY: number; // 0 = on ground, >0 = jumping
  isDucking: boolean;
  activeThought: string | null;
  thoughtTimer?: number;
  activePickupMessage: string | null;
  pickupMessageTimer: number;
  isJoySlowdown?: boolean;
  runFrame: number;
  gameTime: number;
}

export const VIRTUAL_WIDTH = 960;
export const VIRTUAL_HEIGHT = 540;
export const GROUND_Y = 430; // Pixel Y baseline for the ground track
export const PLAYER_X = 180; // Character horizontal anchor on screen

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private particleList: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    size: number;
    alpha: number;
    life: number;
    type: 'rain' | 'petal' | 'heart' | 'spark' | 'dust';
  }[] = [];

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  public render(state: RenderState) {
    const { ctx } = this;
    const { currentDistance, chapter, physicalState, gameTime } = state;

    // Apply Background Grayscale Filter:
    // With every obstacle hit, background shifts towards greyscale.
    // Restores immediately with Joy, or gradually over time post-hit.
    const bgGray = Math.max(
      physicalState.backgroundGrayscale || 0,
      physicalState.grayscaleTimer > 0 ? Math.min(1, physicalState.grayscaleTimer / 2) : 0
    );
    if (bgGray > 0) {
      const grayPercent = Math.min(100, Math.round(bgGray * 100));
      ctx.filter = `grayscale(${grayPercent}%) contrast(${Math.round(100 - bgGray * 14)}%) brightness(${Math.round(100 - bgGray * 8)}%)`;
    } else {
      ctx.filter = 'none';
    }

    // 1. Sky & Background Layers
    this.drawSky(chapter, currentDistance, gameTime);
    this.drawFarParallax(chapter, currentDistance);
    this.drawMidParallax(chapter, currentDistance, gameTime);

    // 2. Ground & Track
    this.drawGround(chapter, currentDistance);

    // Subtle atmospheric tint layer over background when greyscale is active
    if (bgGray > 0) {
      ctx.fillStyle = `rgba(100, 116, 139, ${Math.min(0.24, bgGray * 0.2)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y + 40);
    }

    // Clear filter for Foreground Elements: Obstacles, Pickups, Particles, Character, Partner, Cloud, UI
    ctx.filter = 'none';

    // 3. Obstacles (Benches, math equations, whisper clouds, TVs, etc.)
    this.drawObstacles(state);

    // 4. Pickups (Potted plants with hearts, essays, cutting chai, keys, etc.)
    this.drawPickups(state);

    // 5. Environmental & Trail Particles
    this.updateAndDrawParticles(state);

    // 6. Character & Partner Sprites
    this.drawPlayerCharacter(state);

    // 7. Overhead Physical State: Scribbled Storm Cloud & Rain
    if (physicalState.cloudIntensity > 0.05) {
      this.drawOverheadStormCloud(state);
    }

    // 8. Thought Speech Bubble
    if (state.activeThought) {
      this.drawThoughtBubble(state.activeThought, state);
    }

    // 9. Pickup Notification Toast Banner / Spotlight Card (Option 3)
    if (state.activePickupMessage && state.pickupMessageTimer > 0) {
      this.drawPickupToast(state.activePickupMessage, state.pickupMessageTimer, state.isJoySlowdown);
    }

    // Reset filter
    ctx.filter = 'none';

    // 10. Vignette & Mood Shading
    this.drawMoodVignette(physicalState);
  }

  private drawSky(chapter: ChapterConfig, _dist: number, _time: number) {
    const { ctx } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, chapter.palette.skyTop);
    grad.addColorStop(0.7, chapter.palette.skyBottom);
    grad.addColorStop(1, chapter.palette.horizon);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y);

    // Distant sun / moon / street lamp aura
    ctx.save();
    if (chapter.id === 1) {
      // Warm dusty school afternoon sun
      ctx.fillStyle = 'rgba(255, 220, 160, 0.2)';
      ctx.beginPath();
      ctx.arc(720, 90, 70, 0, Math.PI * 2);
      ctx.fill();
    } else if (chapter.id === 2) {
      // Overcast campus monsoon sky with soft clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(280, 80, 90, 0, Math.PI * 2);
      ctx.arc(360, 75, 110, 0, Math.PI * 2);
      ctx.arc(440, 85, 80, 0, Math.PI * 2);
      ctx.fill();
    } else if (chapter.id === 3) {
      // Smoggy tech city horizon glow
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(0, 180, VIRTUAL_WIDTH, 120);
    } else if (chapter.id === 4) {
      // Golden hour Pride festival sunset
      const sunGrad = ctx.createRadialGradient(480, 220, 20, 480, 220, 260);
      sunGrad.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
      sunGrad.addColorStop(0.5, 'rgba(224, 83, 138, 0.2)');
      sunGrad.addColorStop(1, 'rgba(26, 16, 60, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y);
    }
    ctx.restore();
  }

  private drawFarParallax(chapter: ChapterConfig, dist: number) {
    const { ctx } = this;
    const speed = dist * 0.15;

    ctx.save();
    if (chapter.id === 1) {
      // Distant classroom brick walls & playground fence
      ctx.fillStyle = 'rgba(40, 25, 20, 0.4)';
      for (let i = -1; i < 5; i++) {
        const x = (i * 300 - (speed % 300));
        ctx.fillRect(x, 220, 180, GROUND_Y - 220);
        // Window cutouts
        ctx.fillStyle = 'rgba(255, 230, 180, 0.15)';
        ctx.fillRect(x + 25, 250, 45, 60);
        ctx.fillRect(x + 95, 250, 45, 60);
        ctx.fillStyle = 'rgba(40, 25, 20, 0.4)';
      }
    } else if (chapter.id === 2) {
      // Red brick university arches & colonial clock tower
      ctx.fillStyle = 'rgba(60, 30, 25, 0.5)';
      for (let i = -1; i < 5; i++) {
        const x = (i * 340 - (speed % 340));
        // Arch building
        ctx.fillRect(x, 190, 220, GROUND_Y - 190);
        ctx.beginPath();
        ctx.arc(x + 110, 240, 45, Math.PI, 0);
        ctx.fillStyle = 'rgba(15, 30, 40, 0.5)';
        ctx.fill();
        ctx.fillStyle = 'rgba(60, 30, 25, 0.5)';
      }
    } else if (chapter.id === 3) {
      // Bangalore IT park skyscrapers
      ctx.fillStyle = 'rgba(20, 30, 45, 0.55)';
      for (let i = -1; i < 8; i++) {
        const x = (i * 160 - (speed % 160));
        const height = 120 + ((i * 47) % 110);
        ctx.fillRect(x, GROUND_Y - height, 110, height);
        // Office window grids
        ctx.fillStyle = 'rgba(255, 255, 200, 0.18)';
        for (let row = 0; row < height - 30; row += 24) {
          for (let col = 10; col < 95; col += 20) {
            if ((i + row + col) % 3 !== 0) {
              ctx.fillRect(x + col, GROUND_Y - height + row + 10, 8, 12);
            }
          }
        }
        ctx.fillStyle = 'rgba(20, 30, 45, 0.55)';
      }
    } else if (chapter.id === 4) {
      // Central Delhi avenue with historic trees and tall parliament arch
      ctx.fillStyle = 'rgba(60, 20, 80, 0.45)';
      for (let i = -1; i < 5; i++) {
        const x = (i * 320 - (speed % 320));
        ctx.fillRect(x, 210, 160, GROUND_Y - 210);
      }
    }
    ctx.restore();
  }

  private drawMidParallax(chapter: ChapterConfig, dist: number, time: number) {
    const { ctx } = this;
    const speed = dist * 0.45;

    ctx.save();
    if (chapter.id === 1) {
      // Classroom desks, rusted water cooler, blackboard charts
      for (let i = -1; i < 6; i++) {
        const x = (i * 240 - (speed % 240));
        // Wooden desk pillar
        ctx.fillStyle = '#653a25';
        ctx.fillRect(x, GROUND_Y - 60, 12, 60);
        ctx.fillRect(x + 50, GROUND_Y - 60, 12, 60);
        ctx.fillRect(x - 5, GROUND_Y - 65, 75, 10);
      }
    } else if (chapter.id === 2) {
      // Gulmohar trees swaying with orange petal leaves
      for (let i = -1; i < 5; i++) {
        const x = (i * 280 - (speed % 280));
        // Tree trunk
        ctx.fillStyle = '#3a2016';
        ctx.fillRect(x + 40, GROUND_Y - 140, 18, 140);
        // Orange foliage
        ctx.fillStyle = '#e76f51';
        const sway = Math.sin(time * 2 + i) * 6;
        ctx.beginPath();
        ctx.arc(x + 49 + sway, GROUND_Y - 150, 45, 0, Math.PI * 2);
        ctx.arc(x + 25 + sway, GROUND_Y - 130, 32, 0, Math.PI * 2);
        ctx.arc(x + 72 + sway, GROUND_Y - 135, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (chapter.id === 3) {
      // Metro track pillars and roadside signboards
      for (let i = -1; i < 6; i++) {
        const x = (i * 220 - (speed % 220));
        // Metro concrete pillar
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, GROUND_Y - 160, 32, 160);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 10, GROUND_Y - 165, 52, 12);
      }
    } else if (chapter.id === 4) {
      // Pride March boulevard: bougainvillea trees, multi-colored pennants
      for (let i = -1; i < 6; i++) {
        const x = (i * 220 - (speed % 220));
        // Colorful festival pennant string
        const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'];
        for (let j = 0; j < 6; j++) {
          ctx.fillStyle = colors[j];
          ctx.beginPath();
          ctx.moveTo(x + j * 32, 180 + Math.sin(j) * 5);
          ctx.lineTo(x + j * 32 + 16, 180 + Math.sin(j) * 5);
          ctx.lineTo(x + j * 32 + 8, 205 + Math.sin(j) * 5);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawGround(chapter: ChapterConfig, dist: number) {
    const { ctx } = this;
    const speed = dist;

    // Ground block
    ctx.fillStyle = chapter.palette.ground;
    ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - GROUND_Y);

    // Track surface
    ctx.fillStyle = chapter.palette.track;
    ctx.fillRect(0, GROUND_Y, VIRTUAL_WIDTH, 14);

    // Moving tile markers / road dashes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    for (let x = -(speed % 60); x < VIRTUAL_WIDTH; x += 60) {
      ctx.fillRect(x, GROUND_Y + 4, 30, 5);
    }
  }

  /**
   * Helper to ensure text fits strictly INSIDE any text box with padding and auto-wrapping / auto-scaling.
   * Clips to the interior box area so under no circumstance can any text leak or protrude outside.
   */
  private drawTextInsideBox(
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    text: string,
    options: {
      fontFamily?: string;
      baseFontSize?: number;
      minFontSize?: number;
      fontStyle?: string;
      color?: string;
      align?: 'center' | 'left' | 'right';
      paddingX?: number;
      paddingY?: number;
      lineHeightMultiplier?: number;
      maxLines?: number;
    } = {}
  ) {
    if (!text) return;
    const { ctx } = this;
    const {
      fontFamily = '"Plus Jakarta Sans", sans-serif',
      baseFontSize = 11,
      minFontSize = 7.5,
      fontStyle = 'normal',
      color = '#ffffff',
      align = 'center',
      paddingX = 8,
      paddingY = 4,
      lineHeightMultiplier = 1.25,
      maxLines = 3,
    } = options;

    const maxW = Math.max(10, boxW - paddingX * 2);
    const maxH = Math.max(8, boxH - paddingY * 2);

    ctx.save();

    // 1. Hard clip to the inner box bounds to guarantee zero spillover outside the border
    ctx.beginPath();
    ctx.rect(boxX + 1, boxY + 1, Math.max(1, boxW - 2), Math.max(1, boxH - 2));
    ctx.clip();

    // 2. Iterate font sizes from baseFontSize down to minFontSize to find best fit
    let fontSize = baseFontSize;
    let chosenLines: string[] = [];
    let chosenLineHeight = fontSize * lineHeightMultiplier;

    while (fontSize >= minFontSize) {
      ctx.font = `${fontStyle} ${fontSize}px ${fontFamily}`;
      chosenLineHeight = fontSize * lineHeightMultiplier;
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testW = ctx.measureText(testLine).width;

        if (testW <= maxW) {
          currentLine = testLine;
        } else {
          if (currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            lines.push(word);
            currentLine = '';
          }
        }
      }
      if (currentLine) {
        lines.push(currentLine);
      }

      const totalH = lines.length * chosenLineHeight;
      const allLinesFit = lines.every((l) => ctx.measureText(l).width <= maxW + 2);

      if (lines.length <= maxLines && totalH <= maxH + 4 && allLinesFit) {
        chosenLines = lines;
        break;
      }

      fontSize -= 0.5;
    }

    // Fallback if loop ended: use minFontSize and truncate if needed
    if (chosenLines.length === 0) {
      fontSize = minFontSize;
      ctx.font = `${fontStyle} ${fontSize}px ${fontFamily}`;
      chosenLineHeight = fontSize * lineHeightMultiplier;
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width <= maxW) {
          currentLine = testLine;
        } else {
          if (currentLine) lines.push(currentLine);
          currentLine = word;
          if (lines.length >= maxLines - 1) break;
        }
      }
      if (currentLine && lines.length < maxLines) {
        lines.push(currentLine);
      }
      chosenLines = lines.length > 0 ? lines : [text];
    }

    // 3. Render lines vertically centered inside the box
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    const totalBlockHeight = (chosenLines.length - 1) * chosenLineHeight;
    const startY = boxY + boxH / 2 - totalBlockHeight / 2;

    const drawX =
      align === 'center'
        ? boxX + boxW / 2
        : align === 'left'
        ? boxX + paddingX
        : boxX + boxW - paddingX;

    chosenLines.forEach((line, index) => {
      let renderText = line;
      if (ctx.measureText(renderText).width > maxW) {
        while (renderText.length > 3 && ctx.measureText(renderText + '…').width > maxW) {
          renderText = renderText.slice(0, -1);
        }
        renderText = renderText + '…';
      }
      ctx.fillText(renderText, drawX, startY + index * chosenLineHeight);
    });

    ctx.restore();
  }

  private drawObstacles(state: RenderState) {
    const { ctx } = this;
    const { currentDistance, obstacles } = state;

    obstacles.forEach((obs) => {
      const screenX = obs.x - currentDistance + PLAYER_X;
      if (screenX < -220 || screenX > VIRTUAL_WIDTH + 140) return;

      const isAir = obs.type === 'air';
      const boxW = isAir ? 142 : Math.max(obs.width || 84, 88);
      const boxH = isAir ? 38 : 44;

      // Air obstacles float overhead at GROUND_Y - 96 (duck clearance)
      // Ground hurdles sit firmly on the track at GROUND_Y - boxH (jump clearance)
      const screenY = isAir ? GROUND_Y - 96 : GROUND_Y - boxH;
      const boxCenterX = screenX + boxW / 2;
      const word = (obs.plotWord || (isAir ? 'WHISPERS' : 'RULES')).toUpperCase();
      const shapeType = obs.shape || obs.kind || (isAir ? 'whisper' : 'desk');

      ctx.save();

      if (isAir) {
        this.drawAirObstacleShape(shapeType, word, screenX, screenY, boxW, boxH, boxCenterX);
      } else {
        this.drawGroundObstacleShape(shapeType, word, screenX, screenY, boxW, boxH, boxCenterX);
      }

      ctx.restore();
    });
  }

  private drawAirObstacleShape(
    shape: string,
    word: string,
    x: number,
    y: number,
    w: number,
    h: number,
    centerX: number
  ) {
    const { ctx } = this;
    ctx.save();

    if (shape === 'whisper') {
      // 1. Floating Speech / Whisper Bubble with tail pointing down
      ctx.fillStyle = 'rgba(38, 16, 28, 0.95)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      // Comic whisper tail
      ctx.beginPath();
      ctx.moveTo(centerX - 8, y + h);
      ctx.lineTo(centerX, y + h + 8);
      ctx.lineTo(centerX + 6, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Quote glyph icon
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 16px "Newsreader", serif';
      ctx.fillText('“', x + 10, y + 16);

    } else if (shape === 'eye-cloud') {
      // 2. Classroom Gaze / Stares Cloud with stylized watchful eye
      ctx.fillStyle = 'rgba(30, 20, 36, 0.95)';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      // Stylized Eye icon on left
      const eyeX = x + 16;
      const eyeY = y + h / 2;
      ctx.strokeStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY - 2, 7, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.arc(eyeX, eyeY + 2, 7, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#f3e8ff';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 2.5, 0, Math.PI * 2);
      ctx.fill();

    } else if (shape === 'monitor') {
      // 3. CRT Computer Monitor floating overhead with bezel and screen
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 6);
      ctx.fill();
      ctx.stroke();

      // Inner monitor screen with slight phosphor glow
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
      // Scanline effect
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.fillRect(x + 5, y + 8, w - 10, 2);

    } else if (shape === 'megaphone') {
      // 4. Counter-Protest Megaphone Banner with soundwaves
      ctx.fillStyle = 'rgba(40, 15, 20, 0.95)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      // Megaphone cone on left
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(x + 10, y + h / 2 - 4);
      ctx.lineTo(x + 20, y + h / 2 - 8);
      ctx.lineTo(x + 20, y + h / 2 + 8);
      ctx.lineTo(x + 10, y + h / 2 + 4);
      ctx.closePath();
      ctx.fill();
      // Soundwaves
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 23, y + h / 2, 5, -0.4 * Math.PI, 0.4 * Math.PI);
      ctx.stroke();

    } else if (shape === 'tension-cloud') {
      // 5. Tension / Political disagreement cloud with lightning spark
      ctx.fillStyle = 'rgba(25, 20, 30, 0.95)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.stroke();

      // Jagged little yellow spark on left
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 8);
      ctx.lineTo(x + 10, y + h / 2 + 2);
      ctx.lineTo(x + 16, y + h / 2);
      ctx.lineTo(x + 12, y + h - 8);
      ctx.lineTo(x + 20, y + h / 2 - 4);
      ctx.lineTo(x + 14, y + h / 2 - 2);
      ctx.closePath();
      ctx.fill();

    } else {
      // 6. University Arch / Corridor Banner with notched ends
      ctx.fillStyle = 'rgba(30, 18, 25, 0.95)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      // Side ribbon notches
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(x + 4, y + 4, 3, h - 8);
      ctx.fillRect(x + w - 7, y + 4, 3, h - 8);
    }

    // Action indicator pill on the right, strictly inside the obstacle box
    const duckPillW = 44;
    const duckPillH = 15;
    const duckPillX = x + w - duckPillW - 7;
    const duckPillY = y + (h - duckPillH) / 2;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.roundRect(duckPillX, duckPillY, duckPillW, duckPillH, 4);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▼ DUCK', duckPillX + duckPillW / 2, duckPillY + duckPillH / 2 + 1);

    // Obstacle text auto-fitted and strictly inside the inner box bounds
    this.drawTextInsideBox(
      x + 24,
      y + 3,
      duckPillX - x - 28,
      h - 6,
      word,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        baseFontSize: 11,
        minFontSize: 8,
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        paddingX: 2,
        paddingY: 2,
        maxLines: 1,
      }
    );

    ctx.restore();
  }

  private drawGroundObstacleShape(
    shape: string,
    word: string,
    x: number,
    y: number,
    w: number,
    h: number,
    centerX: number
  ) {
    const { ctx } = this;
    ctx.save();

    if (shape === 'desk') {
      // 1. School Desk Hurdle: wooden top plank, legs, center blackboard plate with word
      ctx.fillStyle = '#78350f'; // Dark wood
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;

      // Desktop surface
      ctx.beginPath();
      ctx.roundRect(x, y, w, 12, 3);
      ctx.fill();
      ctx.stroke();

      // Slanted desk legs down to track
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 5, y + 12, 5, h - 12);
      ctx.fillRect(x + w - 10, y + 12, 5, h - 12);
      // Base feet
      ctx.fillRect(x + 2, GROUND_Y - 4, 12, 4);
      ctx.fillRect(x + w - 14, GROUND_Y - 4, 12, 4);

      // Center blackboard modesty panel
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x + 8, y + 13, w - 16, h - 17);
      ctx.strokeStyle = '#d97706';
      ctx.strokeRect(x + 8, y + 13, w - 16, h - 17);

    } else if (shape === 'hostel-gate' || shape === 'padlock-gate') {
      // 2. University Wrought-Iron Gate with vertical bars & padlock
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;

      // Top iron crossbar with decorative spear points
      ctx.fillRect(x, y, w, 6);
      for (let bx = x + 8; bx < x + w - 4; bx += 10) {
        // Spear point finial
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(bx + 2, y - 5);
        ctx.lineTo(bx - 1, y);
        ctx.lineTo(bx + 5, y);
        ctx.closePath();
        ctx.fill();
        // Vertical iron bar
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx, y + 6, 4, h - 6);
      }

      // Center iron plate for the word
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 10, w - 8, h - 14, 4);
      ctx.fill();
      ctx.stroke();

      // Heavy golden padlock icon
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x + 6, y + 14, 5, 7);

    } else if (shape === 'tv') {
      // 3. Vintage CRT Television Box with antenna rabbit ears
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - 10, y - 8);
      ctx.lineTo(centerX, y);
      ctx.lineTo(centerX + 10, y - 8);
      ctx.stroke();

      // TV cabinet
      ctx.fillStyle = '#3b2112';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h - 4, 4);
      ctx.fill();
      ctx.stroke();

      // CRT screen glass
      ctx.fillStyle = '#020617';
      ctx.fillRect(x + 5, y + 5, w - 16, h - 14);

      // Channel knobs on right
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(x + w - 6, y + 10, 2, 0, Math.PI * 2);
      ctx.arc(x + w - 6, y + 18, 2, 0, Math.PI * 2);
      ctx.fill();

    } else if (shape === 'police-barricade') {
      // 4. Yellow & Black Striped Police Road Barricade
      ctx.fillStyle = '#eab308'; // Safety yellow
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 18, 3);
      ctx.fill();
      ctx.stroke();

      // Diagonal black hazard stripes
      ctx.fillStyle = '#1c1917';
      for (let sx = x; sx < x + w; sx += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 7, y);
        ctx.lineTo(sx - 2, y + 18);
        ctx.lineTo(sx - 9, y + 18);
        ctx.closePath();
        ctx.fill();
      }

      // Steel legs
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 4, y + 18, 5, h - 18);
      ctx.fillRect(x + w - 9, y + 18, 5, h - 18);
      ctx.fillRect(x + 1, GROUND_Y - 4, 11, 4);
      ctx.fillRect(x + w - 12, GROUND_Y - 4, 11, 4);

      // Warning center plate
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.5;
      ctx.fillRect(x + 5, y + 3, w - 10, 12);

    } else if (shape === 'books' || shape === 'forms-stack') {
      // 5. Heavy Stack of Textbooks & Board Exam Question Papers / Forms
      const bookColors = ['#991b1b', '#1e3a8a', '#14532d'];
      for (let i = 0; i < 3; i++) {
        const by = y + i * 11;
        ctx.fillStyle = bookColors[i % bookColors.length];
        ctx.fillRect(x + 2 + i * 2, by, w - 4 - i * 2, 9);
        // Page edges
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x + w - 6, by + 1, 3, 7);
      }
      // Center title plaque
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.fillRect(x + 5, y + 10, w - 10, 16);
      ctx.strokeRect(x + 5, y + 10, w - 10, 16);

    } else if (shape === 'camera-tripod') {
      // 6. Media Press Flash Tripod Barrier
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(centerX, y + 8);
      ctx.lineTo(x + 4, GROUND_Y);
      ctx.moveTo(centerX, y + 8);
      ctx.lineTo(x + w - 4, GROUND_Y);
      ctx.stroke();

      // Camera body
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x + 6, y, w - 12, 18, 3);
      ctx.fill();
      ctx.stroke();

      // Big camera lens glare in center
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(centerX, y + 9, 6, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // 7. Classic Athletic Hurdle
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 12, 3);
      ctx.fill();
      ctx.stroke();

      // Warning stripes on rail
      ctx.fillStyle = 'rgba(254, 243, 199, 0.6)';
      for (let sx = x + 6; sx < x + w - 6; sx += 12) {
        ctx.fillRect(sx, y + 2, 4, 8);
      }

      // Legs
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 6, y + 12, 5, h - 12);
      ctx.fillRect(x + w - 11, y + 12, 5, h - 12);
      ctx.fillRect(x + 2, GROUND_Y - 4, 13, 4);
      ctx.fillRect(x + w - 15, GROUND_Y - 4, 13, 4);
    }

    // Action indicator pill at top, neatly embedded within the top header of the obstacle: "▲ JUMP"
    const jumpPillW = 50;
    const jumpPillH = 12;
    const jumpPillX = centerX - jumpPillW / 2;
    const jumpPillY = y + 1;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(jumpPillX, jumpPillY, jumpPillW, jumpPillH, 3);
    ctx.fill();

    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▲ JUMP', centerX, jumpPillY + jumpPillH / 2 + 1);

    // Center Plaque Box: solid high-contrast dark box with amber/gold border
    const plaqueX = x + 6;
    const plaqueY = y + 15;
    const plaqueW = w - 12;
    const plaqueH = h - 18;

    ctx.fillStyle = 'rgba(16, 12, 22, 0.95)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(plaqueX, plaqueY, plaqueW, plaqueH, 4);
    ctx.fill();
    ctx.stroke();

    // Obstacle text strictly inside the solid plaque box
    this.drawTextInsideBox(
      plaqueX + 2,
      plaqueY + 1,
      plaqueW - 4,
      plaqueH - 2,
      word,
      {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        baseFontSize: 10.5,
        minFontSize: 8,
        fontStyle: 'bold',
        color: '#fef3c7',
        align: 'center',
        paddingX: 3,
        paddingY: 1,
        maxLines: 1,
      }
    );

    ctx.restore();
  }

  private drawPickups(state: RenderState) {
    const { ctx } = this;
    const { currentDistance, pickups, gameTime } = state;

    pickups.forEach((p) => {
      if (p.collected) return;
      const screenX = p.x - currentDistance + PLAYER_X;
      if (screenX < -100 || screenX > VIRTUAL_WIDTH + 100) return;

      const bobY = Math.sin(gameTime * 4 + p.x) * 5;
      const screenY = GROUND_Y - 90 - p.y + bobY;

      ctx.save();

      // Glowing aura
      const aura = ctx.createRadialGradient(screenX + 16, screenY + 16, 4, screenX + 16, screenY + 16, 26);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.6)');
      aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(screenX - 10, screenY - 10, 52, 52);

      if (p.kind === 'potted-plant') {
        // Potted Plant with floating hearts (DIRECTLY FROM SHEET 1 DRAWING!)
        // Terracotta pot
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(screenX + 8, screenY + 18);
        ctx.lineTo(screenX + 24, screenY + 18);
        ctx.lineTo(screenX + 20, screenY + 32);
        ctx.lineTo(screenX + 12, screenY + 32);
        ctx.closePath();
        ctx.fill();

        // Green succulent leaves
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(screenX + 16, screenY + 15, 8, 0, Math.PI * 2);
        ctx.arc(screenX + 10, screenY + 12, 6, 0, Math.PI * 2);
        ctx.arc(screenX + 22, screenY + 12, 6, 0, Math.PI * 2);
        ctx.fill();

        // Floating heart above pot (as drawn on handwritten sheet!)
        ctx.fillStyle = '#f43f5e';
        const hx = screenX + 16;
        const hy = screenY - 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(hx - 5, hy - 6, hx - 10, hy + 2, hx, hy + 8);
        ctx.bezierCurveTo(hx + 10, hy + 2, hx + 5, hy - 6, hx, hy);
        ctx.fill();

      } else if (p.kind === 'bus-seat') {
        // Bus seat view
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(screenX + 6, screenY + 10, 22, 22);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(screenX + 17, screenY + 18, 5, 0, Math.PI * 2);
        ctx.fill();

      } else if (p.kind === 'english-essay' || p.kind === 'thesis') {
        // Paper with gold star
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(screenX + 8, screenY + 6, 18, 24);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(screenX + 11, screenY + 10, 12, 2);
        ctx.fillRect(screenX + 11, screenY + 15, 12, 2);
        // Star
        ctx.fillStyle = '#eab308';
        ctx.font = '12px serif';
        ctx.fillText('★', screenX + 11, screenY + 26);

      } else if (p.kind === 'chai') {
        // Steaming cutting chai glass
        ctx.fillStyle = '#d97706';
        ctx.fillRect(screenX + 10, screenY + 12, 12, 18);
        ctx.strokeStyle = '#fef08a';
        ctx.strokeRect(screenX + 10, screenY + 12, 12, 18);
        // Steam
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.moveTo(screenX + 14, screenY + 10);
        ctx.quadraticCurveTo(screenX + 10, screenY + 4, screenX + 14, screenY);
        ctx.stroke();

      } else if (p.kind === 'apartment-key') {
        // Brass Keys
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(screenX + 12, screenY + 12, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(screenX + 16, screenY + 10, 14, 4);
        ctx.fillRect(screenX + 24, screenY + 14, 4, 4);

      } else if (p.kind === 'sec377' || p.kind === 'poster-kiss') {
        // Rainbow pride symbol / court decree
        const rainbow = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'];
        rainbow.forEach((color, idx) => {
          ctx.fillStyle = color;
          ctx.fillRect(screenX + 6 + idx * 4, screenY + 6, 4, 22);
        });
      } else {
        // Generic sparkling golden jewel
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(screenX + 16, screenY + 16, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  private drawPlayerCharacter(state: RenderState) {
    const { ctx } = this;
    const { character, physicalState, playerY, isDucking, runFrame, chapter } = state;

    ctx.save();

    // Invulnerability blinking feedback during obstacle immunity
    if (physicalState.immunityTimer > 0) {
      if (Math.floor(physicalState.immunityTimer * 16) % 2 === 0) {
        ctx.globalAlpha = 0.4;
      }
    }

    // Jitter on sprite if nervous adrenaline
    let offsetX = 0;
    if (physicalState.jitter) {
      offsetX = (Math.random() - 0.5) * 4;
    }

    const charX = PLAYER_X + offsetX;
    let charY = GROUND_Y - playerY;

    // Ground drop shadow directly on track at GROUND_Y (grounds the player & makes jump height unmistakable)
    const shadowScale = Math.max(0.35, 1 - (playerY / 150));
    const shadowWidth = (isDucking ? 32 : 24) * shadowScale;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(charX, GROUND_Y - 2, shadowWidth, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Partner drop shadow if alongside
    if (physicalState.partnerJoined) {
      ctx.beginPath();
      ctx.ellipse(charX - 32, GROUND_Y - 2, shadowWidth, 5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stumble tumble rotation
    if (physicalState.stumbleTimer > 0) {
      ctx.translate(charX, charY);
      ctx.rotate(-0.15);
      ctx.translate(-charX, -charY);
    }

    // Posture adjustment
    let headOffsetY = 0;
    if (physicalState.posture === 'hunched') {
      headOffsetY = 6;
    } else if (physicalState.posture === 'tall') {
      headOffsetY = -4;
    }

    // DRAW PARTNER (Rohini) alongside if joined in Chapter 4 or college memories
    if (physicalState.partnerJoined) {
      this.drawPartnerSprite(charX - 32, charY, runFrame, isDucking, physicalState.partnerHandHold);
      // Joined hands connection
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(charX - 18, charY - 26);
      ctx.lineTo(charX - 6, charY - 26);
      ctx.stroke();
    }

    // 1. LEGS & FEET
    ctx.fillStyle = character.pantsColor;
    if (isDucking) {
      // Crouched sliding legs
      ctx.fillRect(charX - 16, charY - 14, 34, 14);
      // Shoe
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(charX + 16, charY - 8, 8, 8);
    } else if (playerY > 5) {
      // Jumping legs tucked
      ctx.fillRect(charX - 8, charY - 22, 6, 16);
      ctx.fillRect(charX + 2, charY - 26, 6, 18);
      // Shoes
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(charX - 9, charY - 8, 8, 6);
      ctx.fillRect(charX + 3, charY - 10, 8, 6);
    } else {
      // Running 4-frame cycle
      const f = runFrame % 4;
      let leftLegY = charY - 26;
      let rightLegY = charY - 26;
      let leftFootX = charX - 10;
      let rightFootX = charX + 4;

      if (f === 0) {
        leftFootX -= 6;
        rightFootX += 8;
      } else if (f === 1) {
        leftFootX -= 2;
        rightFootX += 4;
      } else if (f === 2) {
        leftFootX += 6;
        rightFootX -= 8;
      } else {
        leftFootX += 2;
        rightFootX -= 4;
      }

      ctx.fillRect(charX - 6, leftLegY, 5, 22);
      ctx.fillRect(charX + 2, rightLegY, 5, 22);

      // Shoes
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(leftFootX, charY - 6, 8, 6);
      ctx.fillRect(rightFootX, charY - 6, 8, 6);
    }

    // 2. TORSO & CLOTHES
    const torsoY = isDucking ? charY - 28 : charY - 48 + headOffsetY;
    const torsoHeight = isDucking ? 16 : 24;

    // School pinafore vs Kurta vs Office formal vs Pride attire
    ctx.fillStyle = character.shirtColor;
    ctx.fillRect(charX - 8, torsoY, 18, torsoHeight);

    // School uniform collar or Kurta embroidery
    if (chapter.id === 1) {
      // White shirt collar inside pinafore
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(charX - 4, torsoY, 10, 6);
      // Red school tie / badge
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(charX, torsoY + 4, 3, 10);
    } else if (chapter.id === 3) {
      // Collar & subtle pride thread
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(charX - 3, torsoY, 8, 5);
      if (physicalState.trail === 'marigold') {
        // Rainbow embroidered thread on cuff
        ctx.fillStyle = '#eab308';
        ctx.fillRect(charX + 8, torsoY + 14, 4, 4);
      }
    } else if (chapter.id === 4) {
      // Rainbow sash across chest
      const rainbow = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
      rainbow.forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.fillRect(charX - 8 + idx * 3, torsoY + 4 + idx * 3, 6, 3);
      });
    }

    // 3. BACKPACK
    // Sheet 1: "female in uniform with backpack"
    // Sheet 2: "girl, hair in bun, backpack on one side"
    ctx.fillStyle = '#7c2d12';
    if (chapter.id === 2) {
      // College single-strap backpack hanging on one side
      ctx.fillRect(charX - 13, torsoY + 4, 6, 16);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(charX - 10, torsoY + 4);
      ctx.lineTo(charX + 2, torsoY + 12);
      ctx.stroke();
    } else {
      // Double strapped backpack
      ctx.fillRect(charX - 14, torsoY + 2, 7, 18);
    }

    // 4. ARMS & HANDS
    ctx.fillStyle = character.skinTone;
    if (isDucking) {
      ctx.fillRect(charX + 6, torsoY + 6, 12, 5);
    } else {
      const armSwing = Math.sin(runFrame) * 6;
      ctx.fillRect(charX - 4 + armSwing, torsoY + 8, 5, 12);
      ctx.fillRect(charX + 4 - armSwing, torsoY + 8, 5, 12);
    }

    // 5. HEAD & FACE
    const headY = isDucking ? charY - 42 : charY - 64 + headOffsetY;
    ctx.fillStyle = character.skinTone;
    ctx.fillRect(charX - 6, headY, 14, 15);

    // Eyes
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(charX + 2, headY + 5, 3, 3);

    // BLUSH (Sheet 1: "Character cheek red" when looking at girl two benches ahead!)
    if (physicalState.blush) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.beginPath();
      ctx.arc(charX + 3, headY + 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. HAIR
    ctx.fillStyle = character.hairColor;
    if (chapter.id === 2 || character.hairStyle === 'bun') {
      // Sheet 2 note: "girl, hair in bun"
      ctx.fillRect(charX - 8, headY - 4, 18, 8);
      // High bun atop head
      ctx.beginPath();
      ctx.arc(charX - 2, headY - 7, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (chapter.id === 1 || character.hairStyle === 'braids') {
      // Sheet 1: School braids with red ribbons
      ctx.fillRect(charX - 8, headY - 4, 18, 8);
      // Twin braids trailing back
      ctx.fillRect(charX - 12, headY + 2, 5, 16);
      ctx.fillRect(charX - 14, headY + 12, 4, 10);
      // Red ribbons at ends
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(charX - 13, headY + 18, 5, 3);
      ctx.fillRect(charX - 15, headY + 20, 5, 3);
    } else if (character.hairStyle === 'short-crop') {
      // Modern short crop
      ctx.fillRect(charX - 8, headY - 5, 18, 8);
      ctx.fillRect(charX - 9, headY, 4, 8);
    } else {
      // High ponytail
      ctx.fillRect(charX - 8, headY - 4, 18, 8);
      ctx.fillRect(charX - 14, headY - 6, 8, 14);
    }

    ctx.restore();
  }

  private drawPartnerSprite(x: number, y: number, runFrame: number, isDucking: boolean, _handHold: string) {
    const { ctx } = this;
    ctx.save();
    // Rohini sprite (warm peach skin, shoulder bob hair, mustard kurta) - EXACT SAME HEIGHT AS PLAYER (68px / 46px)

    // 1. LEGS & FEET
    ctx.fillStyle = '#334155'; // Dark blue trousers
    if (isDucking) {
      // Crouched sliding legs matching player ducking height
      ctx.fillRect(x - 14, y - 14, 30, 14);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x + 14, y - 8, 8, 8);
    } else {
      // Running animation cycle matching player
      const f = runFrame % 4;
      let leftFootX = x - 8;
      let rightFootX = x + 4;
      if (f === 0) {
        leftFootX -= 4;
        rightFootX += 6;
      } else if (f === 2) {
        leftFootX += 4;
        rightFootX -= 6;
      }
      ctx.fillRect(x - 5, y - 26, 5, 22);
      ctx.fillRect(x + 2, y - 26, 5, 22);

      // Shoes
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(leftFootX, y - 6, 7, 6);
      ctx.fillRect(rightFootX, y - 6, 7, 6);
    }

    // 2. TORSO (Mustard yellow handloom kurta) - EXACT SAME LEVEL AND HEIGHT AS PLAYER
    const torsoY = isDucking ? y - 28 : y - 48;
    const torsoH = isDucking ? 16 : 24;
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(x - 7, torsoY, 16, torsoH);

    // 3. HEAD & FACE - EXACT SAME HEIGHT AS PLAYER
    const headY = isDucking ? y - 42 : y - 64;
    ctx.fillStyle = '#f2c299';
    ctx.fillRect(x - 5, headY, 12, 15);

    // Eyes
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x + 2, headY + 5, 2, 2);

    // Cheerful smile
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + 3, headY + 9, 2.5, 0, Math.PI);
    ctx.stroke();

    // 4. SOFT WAVY BOB HAIR - EXACT SAME TOP LEVEL (headY - 4 = y - 68)
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x - 7, headY - 4, 16, 8);
    ctx.fillRect(x - 8, headY + 2, 4, 14);

    ctx.restore();
  }

  private drawOverheadStormCloud(state: RenderState) {
    const { ctx } = this;
    const { physicalState, playerY, gameTime } = state;
    const cloudOpacity = physicalState.cloudIntensity;

    const cloudX = PLAYER_X - 10;
    const cloudY = GROUND_Y - playerY - 105;

    ctx.save();
    ctx.globalAlpha = Math.min(1, cloudOpacity);

    // Scribbled storm cloud shapes
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(cloudX, cloudY, 18, 0, Math.PI * 2);
    ctx.arc(cloudX + 18, cloudY - 6, 22, 0, Math.PI * 2);
    ctx.arc(cloudX + 36, cloudY, 18, 0, Math.PI * 2);
    ctx.arc(cloudX + 20, cloudY + 8, 16, 0, Math.PI * 2);
    ctx.fill();

    // Scribbled chalk-like rings
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (gameTime * 3 + i) % (Math.PI * 2);
      ctx.arc(cloudX + 18 + Math.cos(angle) * 8, cloudY + Math.sin(angle) * 6, 12, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Falling rain streaks
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 4; r++) {
      const rx = cloudX + 4 + r * 10;
      const ry = cloudY + 18 + ((gameTime * 90 + r * 12) % 36);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  private updateAndDrawParticles(state: RenderState) {
    const { ctx } = this;
    const { physicalState, gameTime } = state;

    // Spawn trail particles based on physical state
    if (physicalState.trail === 'hearts' || physicalState.blush) {
      if (Math.random() < 0.25) {
        this.particleList.push({
          x: PLAYER_X - 10,
          y: GROUND_Y - 30 + (Math.random() - 0.5) * 20,
          vx: -1.5,
          vy: -0.8 - Math.random() * 0.8,
          color: '#f43f5e',
          size: 6,
          alpha: 1,
          life: 45,
          type: 'heart',
        });
      }
    } else if (physicalState.trail === 'marigold') {
      if (Math.random() < 0.3) {
        this.particleList.push({
          x: PLAYER_X - 10,
          y: GROUND_Y - 15,
          vx: -2.5,
          vy: -1.2,
          color: '#f59e0b',
          size: 4,
          alpha: 1,
          life: 40,
          type: 'petal',
        });
      }
    } else if (physicalState.trail === 'rainbow') {
      const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
      this.particleList.push({
        x: PLAYER_X - 12,
        y: GROUND_Y - 18 + (Math.random() - 0.5) * 16,
        vx: -3,
        vy: -0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4,
        alpha: 1,
        life: 35,
        type: 'spark',
      });
    }

    // Update and draw existing particles
    for (let i = this.particleList.length - 1; i >= 0; i--) {
      const p = this.particleList[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.alpha = Math.max(0, p.life / 45);

      if (p.life <= 0) {
        this.particleList.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.type === 'heart') {
        const hx = p.x;
        const hy = p.y;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(hx - 3, hy - 4, hx - 6, hy + 2, hx, hy + 6);
        ctx.bezierCurveTo(hx + 6, hy + 2, hx + 3, hy - 4, hx, hy);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawThoughtBubble(thought: string, state: RenderState) {
    if (!thought) return;
    const { ctx } = this;

    // Fade out smoothly if timer is running low (< 0.8s)
    const alpha = state.thoughtTimer !== undefined ? Math.min(1, Math.max(0, state.thoughtTimer / 0.8)) : 1;
    if (alpha <= 0.01) return;

    // Test text metrics to determine optimal cloud dimensions
    ctx.font = 'italic 14px "Newsreader", Georgia, serif';
    const singleLineWidth = ctx.measureText(thought).width;

    const isMultiLine = singleLineWidth > 280;
    const boxW = Math.min(440, Math.max(220, isMultiLine ? 380 : singleLineWidth + 44));
    const boxH = isMultiLine ? 60 : 42;

    const rawBubbleX = PLAYER_X - 12;
    const bubbleX = Math.max(16, Math.min(VIRTUAL_WIDTH - boxW - 16, rawBubbleX));
    const bubbleY = Math.max(16, GROUND_Y - state.playerY - 84 - boxH);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Subtle drop shadow for floating cloud presence
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    // Cloud of thought body: warm luminous white/ivory
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.strokeStyle = state.physicalState.blush ? '#f43f5e' : '#e7e5e4';
    ctx.lineWidth = 1.6;

    // Rounded cloud body
    ctx.beginPath();
    ctx.roundRect(bubbleX, bubbleY, boxW, boxH, 14);
    ctx.fill();
    ctx.stroke();

    // Reset shadow for cloud puffs and text
    ctx.shadowColor = 'transparent';

    // Cloud puffs along top rim for organic cloud-of-thought silhouette
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.beginPath();
    ctx.arc(bubbleX + boxW * 0.28, bubbleY, 8, Math.PI, 0);
    ctx.arc(bubbleX + boxW * 0.50, bubbleY - 2.5, 10, Math.PI, 0);
    ctx.arc(bubbleX + boxW * 0.72, bubbleY, 8, Math.PI, 0);
    ctx.fill();

    // Trailing thought bubbles floating down toward the player
    const dotAnchorX = Math.max(bubbleX + 24, Math.min(bubbleX + boxW - 24, PLAYER_X + 12));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.strokeStyle = state.physicalState.blush ? '#f43f5e' : '#e7e5e4';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.arc(dotAnchorX, bubbleY + boxH + 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(dotAnchorX - 7, bubbleY + boxH + 15, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thought text strictly contained inside the cloud with comfortable margins
    this.drawTextInsideBox(bubbleX, bubbleY, boxW, boxH, thought, {
      fontFamily: '"Newsreader", Georgia, serif',
      baseFontSize: 14,
      minFontSize: 10.5,
      fontStyle: 'italic',
      color: '#1c1917',
      align: 'center',
      paddingX: 16,
      paddingY: 6,
      maxLines: 3,
    });

    ctx.restore();
  }

  private drawPickupToast(message: string, timer: number, _isSlowdown?: boolean) {
    if (!message) return;
    const { ctx } = this;

    // Fade in smoothly at start, fade out gracefully in the final 0.6s
    const alpha = Math.min(1, timer / 0.6);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Sleek, prominent dimensions at top eye level (below HUD, above runner)
    const bannerW = Math.min(560, VIRTUAL_WIDTH - 60);
    const bannerH = 56;
    const bannerX = (VIRTUAL_WIDTH - bannerW) / 2;
    const bannerY = 66;

    // Radiant amber & golden ambient glow
    ctx.shadowColor = 'rgba(245, 158, 11, 0.6)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 3;

    // Deep rich dark velvet background with luminous golden border
    ctx.fillStyle = 'rgba(18, 14, 24, 0.96)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';

    // Header badge inside card: ✦ MOMENT OF JOY ✦
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('✦ MOMENT OF JOY ✦', VIRTUAL_WIDTH / 2, bannerY + 8);

    // Heartfelt Grade 8 quote text in clear, crisp typography
    this.drawTextInsideBox(bannerX, bannerY + 20, bannerW, bannerH - 24, `“${message}”`, {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      baseFontSize: 13,
      minFontSize: 10,
      fontStyle: 'normal',
      color: '#fef3c7',
      align: 'center',
      paddingX: 20,
      paddingY: 2,
      maxLines: 2,
    });

    ctx.restore();
  }

  private drawMoodVignette(physicalState: PhysicalState) {
    const { ctx } = this;

    ctx.save();
    if (physicalState.mood === 'anxious') {
      // Heavy dark vignette
      const darkGrad = ctx.createRadialGradient(
        VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, 180,
        VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, 480
      );
      darkGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      darkGrad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
      ctx.fillStyle = darkGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    } else if (physicalState.mood === 'warm') {
      // Golden warm vignette
      const goldGrad = ctx.createRadialGradient(
        VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, 220,
        VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, 500
      );
      goldGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
      goldGrad.addColorStop(1, 'rgba(251, 191, 36, 0.15)');
      ctx.fillStyle = goldGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }
    ctx.restore();
  }
}
