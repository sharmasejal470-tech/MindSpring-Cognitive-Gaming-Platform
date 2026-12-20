/**
 * MindSpring Cognitive Platform – Authentic Photo Jigsaw Puzzle Engine (gridpuzzle.js)
 * Real-photo interlocking jigsaw puzzle:
 * - Authentic rounded jigsaw tabs & blanks (knobs & sockets) with 3D beveled die-cut seams
 * - Seamless interlocking board with zero artificial gaps
 * - Recessed white cut-out sockets with soft inner drop-shadow revealed beneath lifted pieces
 * - Dual Interaction: Tap-to-Swap and Drag-and-Drop
 * - Levels: Level 1 (2×2, 4 pieces) → Level 2 (3×3, 9 pieces) → Level 3 (4×4, 16 pieces)
 * - Quick Grid Selector: Play 2×2, 3×3, or 4×4 Cat Jigsaw anytime!
 * - Cognitive Scaffolding: 👁️ Preview, 👻 Ghost Silhouette Guide, 💡 Hint with Golden Pulse
 */

(function (window) {
  'use strict';

  const Voice = (window.MindSpring && window.MindSpring.Voice)
    ? window.MindSpring.Voice
    : { speak: (t) => console.log('Voice:', t), stopListening: () => {}, cancel: () => {} };

  /* ── State ─────────────────────────────────────────────────────────────── */
  let state = {
    level: 1,
    rows: 2,
    cols: 2,
    moves: 0,
    hintsUsed: 0,
    ghostEnabled: false,
    pieces: [],          // [{id, r, c, correctIdx, currentIdx, pieceDataUrl, socketDataUrl, padW, padH, bW, bH}]
    selectedIdx: null,   // currently selected slot index (or null)
    draggingPiece: null, // piece currently being dragged
    trials: [],
    levelStartTime: null,
    isProcessing: false,
    tutorialTimeout: null,
    edgesMap: { hEdges: [], vEdges: [] },
    targetDataUrl: ''
  };

  let onSessionCompleteCallback = null;
  let voiceLangToggle = 'hi-IN';
  let isVideoPlaying = false;
  let videoAnimFrame = null;
  let sessionToken = 0;
  let levelToken = 0;
  let isSessionActive = false;
  const activeTimers = new Set();

  function clearTrackedTimers() {
    activeTimers.forEach(id => clearTimeout(id));
    activeTimers.clear();
    clearTimeout(state.tutorialTimeout);
    state.tutorialTimeout = null;
  }

  function scheduleTimeout(fn, delay) {
    const sTok = sessionToken;
    const lTok = levelToken;
    const id = setTimeout(() => {
      activeTimers.delete(id);
      if (!isSessionActive || sTok !== sessionToken || lTok !== levelToken) return;
      fn();
    }, delay);
    activeTimers.add(id);
    return id;
  }

  /* ── 7-Day Dynamic Puzzle Rotation (Rotates daily for fresh levels) ───── */
  const DAILY_PUZZLES = [
    // 0: Sunday - Safari Friends & Baby Elephant
    [
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' },
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' },
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' }
    ],
    // 1: Monday - Baby Elephant & Safari Friends
    [
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' },
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' },
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' }
    ],
    // 2: Tuesday - Playful Jungle Pals
    [
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' },
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' },
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' }
    ],
    // 3: Wednesday - Safari Adventure
    [
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' },
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' },
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' }
    ],
    // 4: Thursday - Sweet Baby Elephant
    [
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' },
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' },
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' }
    ],
    // 5: Friday - Cute Animal Friends
    [
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' },
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' },
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' }
    ],
    // 6: Saturday - Jungle Celebration
    [
      { img: 'puzzle1.png', hi: '🦁 सफारी मित्र: शेर और जिराफ (Safari Friends)', en: '🦁 Safari Friends (Lion & Giraffe)' },
      { img: 'puzzle2.png', hi: '🐘 नन्हा हाथी और चिड़िया (Baby Elephant & Bird)', en: '🐘 Baby Elephant & Bird' },
      { img: 'puzzle3.png', hi: '🐼 नटखट पांडा और शावक (Playful Panda & Tiger)', en: '🐼 Playful Panda & Tiger Cub' }
    ]
  ];

  function getTodayPuzzle(levelNum) {
    const D = window.MindSpring.Daily;
    const photos = D.uniqueBy(DAILY_PUZZLES.flat(), p => p.img);
    const order = D.pick(photos, photos.length, 'grid-order');
    return order[(levelNum - 1) % order.length];
  }

  /* ── Audio Chimes (Web Audio API) ───────────────────────────────────────── */
  function playChime(type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const t = ctx.currentTime;
      if (type === 'select') {
        // Crisp wooden lift pop
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(780, t + 0.09);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.start(t); osc.stop(t + 0.12);
      } else if (type === 'snap') {
        // Satisfying puzzle snap lock
        osc.type = 'sine';
        osc.frequency.setValueAtTime(750, t);
        osc.frequency.linearRampToValueAtTime(880, t + 0.08);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.start(t); osc.stop(t + 0.18);
      } else if (type === 'correct') {
        // Pleasant sweet chime for correct fit
        [880, 1174.66].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.connect(g); g.connect(ctx.destination);
          o.type = 'sine'; o.frequency.value = f;
          const st = t + i * 0.08;
          g.gain.setValueAtTime(0.18, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.25);
          o.start(st); o.stop(st + 0.25);
        });
      } else if (type === 'hint') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, t);
        osc.frequency.exponentialRampToValueAtTime(940, t + 0.22);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.start(t); osc.stop(t + 0.26);
      } else if (type === 'victory') {
        // Major chord fanfare
        [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.connect(g); g.connect(ctx.destination);
          o.type = 'sine'; o.frequency.value = f;
          const st = t + i * 0.11;
          g.gain.setValueAtTime(0.22, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.38);
          o.start(st); o.stop(st + 0.38);
        });
      }
    } catch (e) {}
  }

  /* ── Jigsaw Edge Topology ───────────────────────────────────────────────── */
  function createEdgesMap(rows, cols) {
    // Horizontal edges between row r and r+1
    const hEdges = [];
    for (let r = 0; r < rows - 1; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) row.push(Math.random() < 0.5 ? 1 : -1);
      hEdges.push(row);
    }
    // Vertical edges between col c and c+1
    const vEdges = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols - 1; c++) row.push(Math.random() < 0.5 ? 1 : -1);
      vEdges.push(row);
    }
    return { hEdges, vEdges };
  }

  /* ── Jigsaw Edge Drawing (Smooth rounded bulb tab & blank) ──────────────── */
  function drawJigsawEdge(ctx, x0, y0, x1, y1, tab) {
    if (tab === 0) {
      ctx.lineTo(x1, y1);
      return;
    }
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    // Left normal pointing outward:
    const nx =  uy * tab;
    const ny = -ux * tab;

    const pt = (u, v) => ({
      x: x0 + ux * (u * len) + nx * (v * len),
      y: y0 + uy * (u * len) + ny * (v * len)
    });

    ctx.lineTo(pt(0.35, 0).x, pt(0.35, 0).y);

    // Bezier 1: neck inward, then flaring out
    const p1 = pt(0.355, -0.035);
    const p2 = pt(0.375, 0.08);
    const p3 = pt(0.40, 0.17);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);

    // Bezier 2: bulb head top-left
    const p4 = pt(0.43, 0.235);
    const p5 = pt(0.47, 0.24);
    const p6 = pt(0.50, 0.24);
    ctx.bezierCurveTo(p4.x, p4.y, p5.x, p5.y, p6.x, p6.y);

    // Bezier 3: bulb head top-right
    const p7 = pt(0.53, 0.24);
    const p8 = pt(0.57, 0.235);
    const p9 = pt(0.60, 0.17);
    ctx.bezierCurveTo(p7.x, p7.y, p8.x, p8.y, p9.x, p9.y);

    // Bezier 4: neck return to base
    const p10 = pt(0.625, 0.08);
    const p11 = pt(0.645, -0.035);
    const p12 = pt(0.65, 0);
    ctx.bezierCurveTo(p10.x, p10.y, p11.x, p11.y, p12.x, p12.y);

    ctx.lineTo(x1, y1);
  }

  /* ── Clockwise Contour of Jigsaw Piece ─────────────────────────────────── */
  function tracePiecePath(ctx, x0, y0, bW, bH, topTab, rightTab, botTab, leftTab) {
    const x1 = x0 + bW;
    const y1 = y0 + bH;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    // Top: (x0, y0) -> (x1, y0)
    drawJigsawEdge(ctx, x0, y0, x1, y0, topTab);
    // Right: (x1, y0) -> (x1, y1)
    drawJigsawEdge(ctx, x1, y0, x1, y1, rightTab);
    // Bottom: (x1, y1) -> (x0, y1)
    drawJigsawEdge(ctx, x1, y1, x0, y1, botTab);
    // Left: (x0, y1) -> (x0, y0)
    drawJigsawEdge(ctx, x0, y1, x0, y0, leftTab);
    ctx.closePath();
  }

  /* ── Render Piece Canvas with 3D Bevel & Satin Finish ──────────────────── */
  function renderPieceCanvas(srcCanvas, r, c, bW, bH, padW, padH, topTab, rightTab, botTab, leftTab) {
    const pW = Math.round(bW + padW * 2);
    const pH = Math.round(bH + padH * 2);
    const tc = document.createElement('canvas');
    tc.width = pW;
    tc.height = pH;
    const ctx = tc.getContext('2d');

    const x0 = padW, y0 = padH;

    // 1. Clip and draw photo content
    ctx.save();
    tracePiecePath(ctx, x0, y0, bW, bH, topTab, rightTab, botTab, leftTab);
    ctx.clip();
    ctx.drawImage(srcCanvas, c * bW - padW, r * bH - padH, pW, pH, 0, 0, pW, pH);

    // Soft satin lighting
    const grad = ctx.createLinearGradient(x0, y0, x0 + bW, y0 + bH);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.02)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, pW, pH);
    ctx.restore();

    // 2. Realistic 3D Die-Cut Bevel:
    // Outer dark groove
    ctx.save();
    tracePiecePath(ctx, x0, y0, bW, bH, topTab, rightTab, botTab, leftTab);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(0, 20, 45, 0.55)';
    ctx.stroke();

    // Inner bright highlight from top-left
    const bevelGrad = ctx.createLinearGradient(x0, y0, x0 + bW, y0 + bH);
    bevelGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    bevelGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
    bevelGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.15)');
    bevelGrad.addColorStop(1, 'rgba(0, 15, 30, 0.55)');
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = bevelGrad;
    ctx.stroke();
    ctx.restore();

    return tc.toDataURL('image/png');
  }

  /* ── Render Recessed Socket Canvas (White cut-out with inner shadow) ───── */
  function renderSocketCanvas(srcCanvas, r, c, bW, bH, padW, padH, topTab, rightTab, botTab, leftTab) {
    const pW = Math.round(bW + padW * 2);
    const pH = Math.round(bH + padH * 2);
    const tc = document.createElement('canvas');
    tc.width = pW;
    tc.height = pH;
    const ctx = tc.getContext('2d');

    const x0 = padW, y0 = padH;

    // 1. Empty slot: faint translucent fill so the blue board shows through
    ctx.save();
    tracePiecePath(ctx, x0, y0, bW, bH, topTab, rightTab, botTab, leftTab);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
    ctx.restore();

    // 2. Bright white contour around the knobbed slot, as in the reference
    ctx.save();
    tracePiecePath(ctx, x0, y0, bW, bH, topTab, rightTab, botTab, leftTab);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();
    ctx.restore();

    return tc.toDataURL('image/png');
  }

  /* ── Slice image into pieces & sockets ─────────────────────────────────── */
  function sliceImage(srcCanvas, rows, cols, edgesMap) {
    const bW = srcCanvas.width / cols;
    const bH = srcCanvas.height / rows;
    const tabSize = 0.24 * Math.min(bW, bH);
    const padW = tabSize * 1.25;
    const padH = tabSize * 1.25;
    const pieces = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const topTab    = (r === 0)         ? 0 : -edgesMap.hEdges[r-1][c];
        const rightTab  = (c === cols - 1)  ? 0 :  edgesMap.vEdges[r][c];
        const botTab    = (r === rows - 1)  ? 0 :  edgesMap.hEdges[r][c];
        const leftTab   = (c === 0)         ? 0 : -edgesMap.vEdges[r][c-1];

        const pieceDataUrl = renderPieceCanvas(srcCanvas, r, c, bW, bH, padW, padH, topTab, rightTab, botTab, leftTab);
        const socketDataUrl = renderSocketCanvas(srcCanvas, r, c, bW, bH, padW, padH, topTab, rightTab, botTab, leftTab);

        pieces.push({
          id: `piece-${r}-${c}`,
          r, c,
          correctIdx: r * cols + c,
          currentIdx: r * cols + c,
          pieceDataUrl,
          socketDataUrl,
          padW, padH, bW, bH
        });
      }
    }
    return pieces;
  }

  /* ── Shuffle pieces ────────────────────────────────────────────────────── */
  function shufflePieces(pieces) {
    const idxs = pieces.map((_, i) => i);
    do {
      for (let i = idxs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [idxs[j], idxs[i]] = [idxs[i], idxs[j]];
      }
    } while (idxs.every((v, i) => v === i) && pieces.length > 1);

    pieces.forEach((p, i) => { p.currentIdx = idxs[i]; });
    return pieces;
  }

  function getLang() {
    return localStorage.getItem('mindspring-lang') || 'hi-IN';
  }

  /* ═══════════════════════════════════════════════════════════════════════ */
  const GridPuzzle = {

    init(instructionsContainer, activeContainer, resultsContainer, onComplete) {
      clearTrackedTimers();
      this.stopVideoTutorial();
      isSessionActive = true;
      sessionToken++;
      levelToken++;

      onSessionCompleteCallback = onComplete;
      Object.assign(state, {
        level: 1,
        rows: 2,
        cols: 2,
        moves: 0,
        hintsUsed: 0,
        ghostEnabled: false,
        pieces: [],
        selectedIdx: null,
        draggingPiece: null,
        trials: [],
        isProcessing: false,
        tutorialTimeout: null
      });

      voiceLangToggle = getLang();
      const isHi = voiceLangToggle === 'hi-IN';

      const instrTitle = document.getElementById('instr-title');
      const instrIcon  = document.getElementById('instr-icon');
      const instrDesc  = document.getElementById('instr-description');

      if (instrTitle) instrTitle.textContent = isHi ? 'फ़ोटो जिग्सॉ पहेली' : 'Photo Jigsaw Puzzle';
      if (instrIcon)  instrIcon.textContent = '🧩';
      if (instrDesc) {
        instrDesc.innerHTML = `
          <div class="instr-lang-section">
            <strong>🇮🇳 हिंदी निर्देश:</strong>
            <p><strong>लक्ष्य:</strong> असली तस्वीर के सुंदर जिग्सॉ टुकड़ों को सही जगह पर लगाकर पूरी तस्वीर बनाएं!</p>
            <ul>
              <li><strong>टैप करके बदलें:</strong> किसी भी टुकड़े पर टैप करें, वह ऊपर उठ जाएगा। फिर दूसरे टुकड़े पर टैप करें — दोनों की जगह बदल जाएगी।</li>
              <li><strong>ड्रैग और ड्रॉप:</strong> आप टुकड़े को सीधे खींचकर (Drag) भी अपनी मनपसंद जगह पर रख सकते हैं।</li>
              <li><strong>💡 संकेत और 👁️ प्रीव्यू:</strong> सहायता के लिए संकेत या पूरी तस्वीर देखने का बटन दबाएं।</li>
            </ul>
          </div>
          <hr class="instr-divider" style="margin:1rem 0;border:0;border-top:1px dashed var(--border-color);">
          <div class="instr-lang-section">
            <strong>🇬🇧 English Instructions:</strong>
            <p><strong>Goal:</strong> Fit the authentic interlocking jigsaw puzzle pieces together to recreate the real photo!</p>
            <ul>
              <li><strong>Tap to Swap:</strong> Tap any piece to lift it up, then tap another piece or slot to swap.</li>
              <li><strong>Drag & Drop:</strong> Smoothly drag any piece to place it into position.</li>
              <li><strong>Scaffolding:</strong> Use 👁️ Preview to view the complete photo, 👻 Ghost for faint guide, or 💡 Hint for assistance.</li>
            </ul>
          </div>
          <!-- Video Demo canvas -->
          <div class="tutorial-player-container" style="margin-top:1.5rem;">
            <div style="text-align:center;padding:1.25rem;border:2px dashed var(--primary);border-radius:12px;background:rgba(14,165,233,0.04);">
              <h4 style="margin-bottom:0.5rem;color:var(--primary);display:flex;align-items:center;justify-content:center;gap:6px;">
                🎥 Video Tutorial (वीडियो ट्यूटोरियल)
              </h4>
              <div style="position:relative;width:100%;max-width:520px;height:260px;margin:0 auto;background:#0f172a;border-radius:10px;overflow:hidden;border:3px solid var(--border-color);display:flex;flex-direction:column;align-items:center;justify-content:center;">
                <canvas id="gp-video-canvas" width="520" height="260" style="width:100%;height:100%;"></canvas>
                <div id="gp-video-overlay" style="position:absolute;bottom:10px;background:rgba(0,0,0,0.82);color:#fff;padding:6px 16px;border-radius:20px;font-size:0.88rem;font-weight:600;text-align:center;max-width:90%;">
                  ${isHi ? 'वीडियो देखने के लिए नीचे बटन दबाएं!' : 'Click Play to watch step-by-step demo!'}
                </div>
              </div>
              <div style="display:flex;justify-content:center;gap:10px;margin-top:1rem;flex-wrap:wrap;">
                <button id="btn-gp-play-hi" class="btn btn-primary" type="button">▶️ हिंदी वीडियो देखें</button>
                <button id="btn-gp-play-en" class="btn btn-secondary" type="button">▶️ Play English Video</button>
                <button id="btn-gp-stop-video" class="btn btn-outline" type="button">⏹️ Pause</button>
              </div>
            </div>
          </div>
        `;
      }

      const btnHi   = document.getElementById('btn-gp-play-hi');
      const btnEn   = document.getElementById('btn-gp-play-en');
      const btnStop = document.getElementById('btn-gp-stop-video');
      if (btnHi)   btnHi.onclick   = (e) => { e.stopPropagation(); this.startVideoTutorial('hi-IN'); };
      if (btnEn)   btnEn.onclick   = (e) => { e.stopPropagation(); this.startVideoTutorial('en-US'); };
      if (btnStop) btnStop.onclick = (e) => { e.stopPropagation(); this.stopVideoTutorial(); };

      const startBtn = document.getElementById('btn-start-playing');
      if (startBtn) {
        startBtn.textContent = isHi ? 'गतिविधि शुरू करें (Start Activity)' : 'Start Activity';
        startBtn.onclick = () => {
          Voice.stopListening(); Voice.cancel();
          this.stopVideoTutorial();
          clearTimeout(state.tutorialTimeout);
          document.getElementById('game-instructions-screen').classList.add('hidden');
          document.getElementById('game-active-screen').classList.remove('hidden');
          this.startLevel(1);
        };
      }
    },

    /* ── Video Tutorial ─────────────────────────────────────────────────── */
    startVideoTutorial(lang) {
      const canvas = document.getElementById('gp-video-canvas');
      const overlay = document.getElementById('gp-video-overlay');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      voiceLangToggle = lang || getLang();
      const isHi = voiceLangToggle === 'hi-IN';
      isVideoPlaying = true;
      let frame = 0;
      Voice.cancel();
      Voice.speak(
        isHi
          ? 'जिग्सॉ टुकड़े पर टैप करके उसे उठाएं, फिर दूसरे टुकड़े पर टैप करके उसकी जगह बदलें।'
          : 'Tap a piece to lift it up, then tap another to swap their positions.',
        voiceLangToggle
      );

      const loop = () => {
        if (!isVideoPlaying || !isSessionActive) return;
        frame++;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 520, 260);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isHi ? '🧩 असली जिग्सॉ पहेली — टैप या ड्रैग करके जोड़ें' : '🧩 Real Photo Jigsaw — Tap or Drag to Fit Pieces', 260, 24);

        const gx = 180, gy = 50, s = 80;
        const cyc = frame % 300;

        for (let i = 0; i < 4; i++) {
          const r = Math.floor(i / 2), c = i % 2;
          const px = gx + c * s, py = gy + r * s;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px, py, s, s);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(px, py, s, s);
        }

        if (cyc < 80) {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(gx + 4, gy + 4, s - 8, s - 8);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 4;
          ctx.strokeRect(gx, gy, s, s);
          ctx.fillStyle = '#fef08a';
          ctx.font = '28px sans-serif';
          ctx.fillText('👆', gx + s / 2, gy + s + 28);
          if (overlay) overlay.textContent = isHi ? '1. पहला टुकड़ा टैप करें (वह ऊपर उठेगा)' : '1. Tap first piece (lifts up)';
        } else if (cyc < 160) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(gx + 6, gy + 6, s - 12, s - 12);
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(gx + 4, gy - 8, s - 8, s - 8);
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 4;
          ctx.strokeRect(gx, gy + s, s, s);
          ctx.fillStyle = '#10b981';
          ctx.font = '28px sans-serif';
          ctx.fillText('👆', gx + s / 2, gy + s * 2 + 10);
          if (overlay) overlay.textContent = isHi ? '2. दूसरा टुकड़ा टैप करें — दोनों बदल जाएंगे!' : '2. Tap second piece — they swap!';
        } else if (cyc < 240) {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(gx + 4, gy + 4, s - 8, s - 8);
          ctx.fillRect(gx + s + 4, gy + 4, s - 8, s - 8);
          ctx.fillRect(gx + 4, gy + s + 4, s - 8, s - 8);
          ctx.fillRect(gx + s + 4, gy + s + 4, s - 8, s - 8);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('✨ Swapped & Locked! ✨', gx + s, gy + s * 2 + 30);
          if (overlay) overlay.textContent = isHi ? '3. जगह बदल गई! सभी टुकड़ों को सही जोड़ें।' : '3. Swapped! Recreate the whole picture.';
        } else {
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText('⭐ पहेली पूरी हुई! (Complete!) ⭐', gx + s, gy + s + 10);
          if (overlay) overlay.textContent = isHi ? '4. पूरी तस्वीर बन गई — स्तर पूरा!' : '4. Photo complete — Level Cleared!';
        }

        videoAnimFrame = requestAnimationFrame(loop);
      };
      if (videoAnimFrame) cancelAnimationFrame(videoAnimFrame);
      loop();
    },

    stopVideoTutorial() {
      isVideoPlaying = false;
      if (videoAnimFrame) {
        cancelAnimationFrame(videoAnimFrame);
        videoAnimFrame = null;
      }
    },

    /* ── Start Level ────────────────────────────────────────────────────── */
    startLevel(levelNum, customCols) {
      if (!isSessionActive) return;
      clearTrackedTimers();
      levelToken++;

      state.level = levelNum;
      if (customCols) {
        state.rows = customCols;
        state.cols = customCols;
      } else if (levelNum === 1) {
        state.rows = 2; state.cols = 2;
      } else if (levelNum === 2) {
        state.rows = 3; state.cols = 3;
      } else {
        state.rows = 4; state.cols = 4;
      }

      state.moves = 0;
      state.hintsUsed = 0;
      state.selectedIdx = null;
      state.draggingPiece = null;
      state.levelStartTime = Date.now();
      state.isProcessing = false;

      const activeScreen = document.getElementById('game-active-screen');
      if (activeScreen) {
        activeScreen.innerHTML = `
          <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:440px;gap:1.2rem;">
            <div style="font-size:3.5rem;animation:jigsaw-spin 1.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;">🧩</div>
            <p style="font-size:1.15rem;font-weight:700;color:var(--primary);letter-spacing:0.3px;">
              ${getLang()==='hi-IN' ? 'जिग्सॉ पहेली तैयार हो रही है...' : 'Crafting authentic jigsaw pieces...'}
            </p>
          </div>
          <style>@keyframes jigsaw-spin{0%{transform:rotate(0deg) scale(1)}50%{transform:rotate(180deg) scale(1.15)}100%{transform:rotate(360deg) scale(1)}}</style>
        `;
      }

      const activePuzzle = getTodayPuzzle(levelNum);
      const src = activePuzzle.img;

      const sTok = sessionToken;
      const lTok = levelToken;
      const img = new Image();
      img.onload = () => {
        if (!isSessionActive || sTok !== sessionToken || lTok !== levelToken) return;
        // High-definition square canvas: 480x480
        const boardDimension = 480;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = boardDimension;
        srcCanvas.height = boardDimension;
        const ctx = srcCanvas.getContext('2d');

        // Center-fit full cartoon illustration to square board (keep whole scene visible)
        const full = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = Math.max(0, Math.round((img.naturalWidth - full) / 2));
        const sy = Math.max(0, Math.round((img.naturalHeight - full) / 2));
        ctx.drawImage(img, sx, sy, full, full, 0, 0, boardDimension, boardDimension);

        state.targetDataUrl = srcCanvas.toDataURL('image/jpeg', 0.95);
        state.edgesMap = createEdgesMap(state.rows, state.cols);
        const allPieces = sliceImage(srcCanvas, state.rows, state.cols, state.edgesMap);
        state.pieces = shufflePieces(allPieces);

        this.renderBoard(boardDimension);

        voiceLangToggle = getLang();
        const isHi = voiceLangToggle === 'hi-IN';
        const lbl = activePuzzle;
        Voice.speak(
          isHi
            ? `स्तर ${levelNum}: ${lbl.hi}। टुकड़ों को जोड़कर तस्वीर पूरी करें।`
            : `Level ${levelNum}: ${lbl.en}. Reassemble the puzzle pieces.`,
          voiceLangToggle
        );
      };

      img.onerror = () => {
        if (!isSessionActive || sTok !== sessionToken || lTok !== levelToken) return;
        // Fallback procedural canvas
        const boardDimension = 480;
        const srcCanvas = this.generateFallbackArtwork(levelNum, boardDimension, boardDimension);
        state.targetDataUrl = srcCanvas.toDataURL();
        state.edgesMap = createEdgesMap(state.rows, state.cols);
        const allPieces = sliceImage(srcCanvas, state.rows, state.cols, state.edgesMap);
        state.pieces = shufflePieces(allPieces);
        this.renderBoard(boardDimension);
      };

      img.src = src;
    },

    generateFallbackArtwork(level, width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.5, '#818cf8');
      g.addColorStop(1, '#ec4899');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(width/2, height/2, width*0.35, 0, Math.PI*2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🦁 Safari Friends', width/2, height/2 + 16);
      return canvas;
    },

    /* ── Render Board UI ─────────────────────────────────────────────────── */
    renderBoard(boardDimension) {
      const activeScreen = document.getElementById('game-active-screen');
      if (!activeScreen) return;

      boardDimension = boardDimension || 480;
      const isHi = getLang() === 'hi-IN';
      const lbl = getTodayPuzzle(state.level);
      const correctCount = this.countCorrect();
      const totalPieces = state.rows * state.cols;

      activeScreen.innerHTML = `
        <div class="jigsaw-arena">

          <!-- Header Bar -->
          <div class="jigsaw-header">
            <div class="jigsaw-badge-group">
              <span class="jigsaw-badge-icon">🧩</span>
              <div>
                <div class="jigsaw-badge-title">${isHi ? lbl.hi : lbl.en}</div>
                <div class="jigsaw-badge-sub">
                  ${isHi ? 'स्तर ' + state.level : 'Level ' + state.level} · ${state.rows}×${state.cols} · ${totalPieces} ${isHi ? 'टुकड़े' : 'pieces'}
                </div>
              </div>
            </div>

            <!-- Quick Level / Grid Switcher -->
            <div class="jigsaw-grid-selector" role="group" aria-label="Grid size">
              <button type="button" class="btn-grid-tab ${state.cols === 2 ? 'active' : ''}" data-grid="2">2×2</button>
              <button type="button" class="btn-grid-tab ${state.cols === 3 ? 'active' : ''}" data-grid="3">3×3</button>
              <button type="button" class="btn-grid-tab ${state.cols === 4 ? 'active' : ''}" data-grid="4">4×4</button>
            </div>

            <!-- Stats: Moves & Progress -->
            <div class="jigsaw-stats-group">
              <div class="jigsaw-stat-pill">
                <span>🔄</span>
                <span>${isHi ? 'अदला-बदली' : 'Swaps'}: <strong id="jigsaw-moves">${state.moves}</strong></span>
              </div>
              <div class="jigsaw-stat-pill">
                <span>⭐</span>
                <span>${isHi ? 'सही' : 'Correct'}: <strong id="jigsaw-correct-count">${correctCount}</strong> / ${totalPieces}</span>
              </div>
            </div>

            <!-- Actions: Preview, Ghost, Hint -->
            <div class="jigsaw-actions-group">
              <button type="button" id="btn-jigsaw-preview" class="btn btn-outline btn-sm">
                👁️ ${isHi ? 'देखें' : 'Preview'}
              </button>
              <button type="button" id="btn-jigsaw-ghost" class="btn btn-outline btn-sm ${state.ghostEnabled ? 'active-ghost' : ''}">
                👻 ${isHi ? 'छाया' : 'Ghost'}
              </button>
              <button type="button" id="btn-jigsaw-hint" class="btn btn-secondary btn-sm">
                💡 ${isHi ? 'संकेत' : 'Hint'}
              </button>
            </div>
          </div>

          <!-- Preview Modal -->
          <div id="jigsaw-preview-modal" class="jigsaw-modal hidden">
            <div class="jigsaw-modal-card">
              <div class="jigsaw-modal-head">
                <h3>🖼️ ${isHi ? 'पूरी तस्वीर' : 'Target Picture'}</h3>
                <button type="button" id="btn-jigsaw-close-preview" class="btn-text">✖</button>
              </div>
              <img src="${state.targetDataUrl}" alt="Target" class="jigsaw-modal-img">
              <p class="jigsaw-modal-sub">${isHi ? 'टुकड़ों को मिलाकर यही तस्वीर बनाएं।' : 'Reassemble the pieces to match this picture.'}</p>
            </div>
          </div>

          <!-- Main Puzzle Board Wrap -->
          <div class="jigsaw-board-wrap">
            <div class="jigsaw-board-frame"
                 id="jigsaw-board-frame"
                 style="width:${boardDimension}px; height:${boardDimension}px;">

              <!-- Ghost Silhouette Guide (faint target photo) -->
              <div class="jigsaw-ghost-layer ${state.ghostEnabled ? 'visible' : ''}"
                   id="jigsaw-ghost-layer"
                   style="background-image:url('${state.targetDataUrl}');"></div>

              <!-- Recessed Sockets Layer (underneath every piece) -->
              <div class="jigsaw-sockets-layer" id="jigsaw-sockets-layer">
                ${this.renderSocketsHTML(boardDimension)}
              </div>

              <!-- Interactive Pieces Layer (interlocking die-cut pieces) -->
              <div class="jigsaw-pieces-layer" id="jigsaw-pieces-layer">
                ${this.renderPiecesHTML(boardDimension)}
              </div>

            </div>

            <!-- Progress Bar -->
            <div class="jigsaw-progress-bar-wrap">
              <div class="jigsaw-progress-track">
                <div class="jigsaw-progress-fill" id="jigsaw-progress-fill"
                     style="width:${Math.round(correctCount / totalPieces * 100)}%"></div>
              </div>
            </div>
          </div>

          <p class="jigsaw-instruction-tip">
            ${isHi ? '💡 किसी भी टुकड़े पर टैप करें या उसे खींचकर (Drag) सही जगह रखें।' : '💡 Tap any piece to lift and swap, or drag and drop into position.'}
          </p>

        </div>
      `;

      this.bindEvents(boardDimension);
    },

    /* ── Render Sockets HTML (Recessed White Cutouts) ─────────────────────── */
    renderSocketsHTML(boardDimension) {
      const bW = boardDimension / state.cols;
      const bH = boardDimension / state.rows;
      let html = '';

      // Each slot position on the board has its matching socket cutout
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const slotIdx = r * state.cols + c;
          // Find the piece whose correctIdx is this slot
          const targetPiece = state.pieces.find(p => p.correctIdx === slotIdx);
          if (!targetPiece) continue;

          const padW = targetPiece.padW;
          const padH = targetPiece.padH;
          const pW = bW + padW * 2;
          const pH = bH + padH * 2;
          const left = c * bW - padW;
          const top  = r * bH - padH;

          html += `
            <div class="jigsaw-socket"
                 id="socket-${slotIdx}"
                 data-slot-idx="${slotIdx}"
                 style="
                   left:${left}px;
                   top:${top}px;
                   width:${pW}px;
                   height:${pH}px;
                 ">
              <img src="${targetPiece.socketDataUrl}"
                   alt="socket"
                   draggable="false"
                   class="jigsaw-socket-img">
            </div>
          `;
        }
      }
      return html;
    },

    /* ── Render Interlocking Pieces HTML ─────────────────────────────────── */
    renderPiecesHTML(boardDimension) {
      const bW = boardDimension / state.cols;
      const bH = boardDimension / state.rows;

      return state.pieces.map((p) => {
        // Compute position based on p.currentIdx
        const curR = Math.floor(p.currentIdx / state.cols);
        const curC = p.currentIdx % state.cols;
        const left = curC * bW - p.padW;
        const top  = curR * bH - p.padH;
        const pW   = bW + p.padW * 2;
        const pH   = bH + p.padH * 2;
        const isSelected = state.selectedIdx === p.currentIdx;
        const isCorrect  = p.currentIdx === p.correctIdx;

        return `
          <div class="jigsaw-piece ${isSelected ? 'jigsaw-piece-lifted' : ''} ${isCorrect ? 'jigsaw-piece-correct' : ''}"
               id="${p.id}"
               data-piece-id="${p.id}"
               data-current-idx="${p.currentIdx}"
               data-correct-idx="${p.correctIdx}"
               style="
                 left:${left}px;
                 top:${top}px;
                 width:${pW}px;
                 height:${pH}px;
               ">
            <img src="${p.pieceDataUrl}" alt="piece" draggable="false" class="jigsaw-piece-img">
            ${isCorrect ? '<div class="jigsaw-piece-badge">✓</div>' : ''}
          </div>
        `;
      }).join('');
    },

    countCorrect() {
      return state.pieces.filter(p => p.correctIdx === p.currentIdx).length;
    },

    /* ── Bind Pointer Events (Tap-to-Swap & Drag-and-Drop) ────────────────── */
    bindEvents(boardDimension) {
      const frame = document.getElementById('jigsaw-board-frame');
      const piecesLayer = document.getElementById('jigsaw-pieces-layer');
      if (!frame || !piecesLayer) return;

      const bW = boardDimension / state.cols;
      const bH = boardDimension / state.rows;

      // Grid tabs switcher
      document.querySelectorAll('.btn-grid-tab').forEach(btn => {
        btn.onclick = (e) => {
          const g = parseInt(btn.getAttribute('data-grid'), 10);
          this.startLevel(state.level, g);
        };
      });

      // Preview Modal
      const btnPreview = document.getElementById('btn-jigsaw-preview');
      const modal = document.getElementById('jigsaw-preview-modal');
      const btnClosePreview = document.getElementById('btn-jigsaw-close-preview');
      if (btnPreview && modal) btnPreview.onclick = () => modal.classList.remove('hidden');
      if (btnClosePreview && modal) btnClosePreview.onclick = () => modal.classList.add('hidden');

      // Ghost Guide Toggle
      const btnGhost = document.getElementById('btn-jigsaw-ghost');
      const ghostLayer = document.getElementById('jigsaw-ghost-layer');
      if (btnGhost && ghostLayer) {
        btnGhost.onclick = () => {
          state.ghostEnabled = !state.ghostEnabled;
          ghostLayer.classList.toggle('visible', state.ghostEnabled);
          btnGhost.classList.toggle('active-ghost', state.ghostEnabled);
        };
      }

      // Hint
      const btnHint = document.getElementById('btn-jigsaw-hint');
      if (btnHint) btnHint.onclick = () => this.giveHint(boardDimension);

      /* ── Pointer Handling on Pieces ── */
      let activePointerId = null;
      let startX = 0, startY = 0;
      let initialLeft = 0, initialTop = 0;
      let isDragging = false;
      let draggedEl = null;
      let draggedPiece = null;

      const onPointerDown = (e) => {
        if (state.isProcessing) return;
        const pieceEl = e.target.closest('.jigsaw-piece');
        if (!pieceEl) return;

        const pieceId = pieceEl.getAttribute('data-piece-id');
        draggedPiece = state.pieces.find(p => p.id === pieceId);
        if (!draggedPiece) return;

        activePointerId = e.pointerId;
        pieceEl.setPointerCapture(e.pointerId);

        startX = e.clientX;
        startY = e.clientY;
        initialLeft = parseFloat(pieceEl.style.left) || 0;
        initialTop  = parseFloat(pieceEl.style.top)  || 0;
        isDragging = false;
        draggedEl = pieceEl;
      };

      const onPointerMove = (e) => {
        if (e.pointerId !== activePointerId || !draggedEl || !draggedPiece) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!isDragging && Math.hypot(dx, dy) > 8) {
          isDragging = true;
          draggedEl.classList.add('jigsaw-piece-dragging');
          playChime('select');
        }

        if (isDragging) {
          draggedEl.style.left = `${initialLeft + dx}px`;
          draggedEl.style.top  = `${initialTop + dy}px`;

          // Check hover over slots
          const frameRect = frame.getBoundingClientRect();
          const curPointerX = e.clientX - frameRect.left;
          const curPointerY = e.clientY - frameRect.top;
          const hoverCol = Math.floor(curPointerX / bW);
          const hoverRow = Math.floor(curPointerY / bH);

          document.querySelectorAll('.jigsaw-socket').forEach(s => s.classList.remove('jigsaw-socket-hover'));
          if (hoverCol >= 0 && hoverCol < state.cols && hoverRow >= 0 && hoverRow < state.rows) {
            const hIdx = hoverRow * state.cols + hoverCol;
            const sock = document.getElementById(`socket-${hIdx}`);
            if (sock) sock.classList.add('jigsaw-socket-hover');
          }
        }
      };

      const onPointerUp = (e) => {
        if (e.pointerId !== activePointerId || !draggedEl || !draggedPiece) return;
        document.querySelectorAll('.jigsaw-socket').forEach(s => s.classList.remove('jigsaw-socket-hover'));

        if (isDragging) {
          // Finish drag & drop
          draggedEl.classList.remove('jigsaw-piece-dragging');
          const frameRect = frame.getBoundingClientRect();
          const endPointerX = e.clientX - frameRect.left;
          const endPointerY = e.clientY - frameRect.top;
          const dropCol = Math.floor(endPointerX / bW);
          const dropRow = Math.floor(endPointerY / bH);

          if (dropCol >= 0 && dropCol < state.cols && dropRow >= 0 && dropRow < state.rows) {
            const targetSlotIdx = dropRow * state.cols + dropCol;
            if (targetSlotIdx !== draggedPiece.currentIdx) {
              this.swapSlots(draggedPiece.currentIdx, targetSlotIdx, boardDimension);
            } else {
              this.animatePieceToSlot(draggedPiece, draggedPiece.currentIdx, boardDimension);
            }
          } else {
            // Dropped outside board, return to original slot
            this.animatePieceToSlot(draggedPiece, draggedPiece.currentIdx, boardDimension);
          }
        } else {
          // Simple Tap / Click
          const tappedIdx = draggedPiece.currentIdx;
          this.handleTapSlot(tappedIdx, boardDimension);
        }

        try { draggedEl.releasePointerCapture(e.pointerId); } catch (_) {}
        activePointerId = null;
        draggedEl = null;
        draggedPiece = null;
        isDragging = false;
      };

      const onPointerCancel = (e) => {
        if (e.pointerId === activePointerId && draggedPiece) {
          this.animatePieceToSlot(draggedPiece, draggedPiece.currentIdx, boardDimension);
          if (draggedEl) draggedEl.classList.remove('jigsaw-piece-dragging');
          activePointerId = null;
          draggedEl = null;
          draggedPiece = null;
          isDragging = false;
        }
      };

      piecesLayer.addEventListener('pointerdown', onPointerDown);
      piecesLayer.addEventListener('pointermove', onPointerMove);
      piecesLayer.addEventListener('pointerup', onPointerUp);
      piecesLayer.addEventListener('pointercancel', onPointerCancel);
    },

    /* ── Handle Tap / Click on Slot ───────────────────────────────────────── */
    handleTapSlot(slotIdx, boardDimension) {
      if (state.selectedIdx === null) {
        // Select piece at slotIdx (lifts it up)
        state.selectedIdx = slotIdx;
        playChime('select');
        this.updateSelectionState();
      } else if (state.selectedIdx === slotIdx) {
        // Deselect
        state.selectedIdx = null;
        playChime('snap');
        this.updateSelectionState();
      } else {
        // Swap selected piece with this slot!
        const fromIdx = state.selectedIdx;
        state.selectedIdx = null;
        this.updateSelectionState();
        this.swapSlots(fromIdx, slotIdx, boardDimension);
      }
    },

    /* ── Swap Two Slots ───────────────────────────────────────────────────── */
    swapSlots(slotA, slotB, boardDimension) {
      if (!isSessionActive) return;
      const pieceA = state.pieces.find(p => p.currentIdx === slotA);
      const pieceB = state.pieces.find(p => p.currentIdx === slotB);

      if (pieceA) pieceA.currentIdx = slotB;
      if (pieceB) pieceB.currentIdx = slotA;

      state.moves++;
      const movesEl = document.getElementById('jigsaw-moves');
      if (movesEl) movesEl.textContent = state.moves;

      // Animate both pieces smoothly to their new positions
      if (pieceA) this.animatePieceToSlot(pieceA, slotB, boardDimension);
      if (pieceB) this.animatePieceToSlot(pieceB, slotA, boardDimension);

      // Play snap lock sound
      playChime('snap');

      // Update progress
      const correctCount = this.countCorrect();
      const totalPieces = state.rows * state.cols;
      const countEl = document.getElementById('jigsaw-correct-count');
      const fillEl  = document.getElementById('jigsaw-progress-fill');
      if (countEl) countEl.textContent = correctCount;
      if (fillEl)  fillEl.style.width  = Math.round(correctCount / totalPieces * 100) + '%';

      // Check if newly placed piece is correct
      if (pieceA && pieceA.currentIdx === pieceA.correctIdx) {
        playChime('correct');
      }

      // Check level completion
      if (correctCount === totalPieces) {
        state.isProcessing = true;
        scheduleTimeout(() => this.handleVictory(), 300);
      }
    },

    /* ── Animate Piece to Destination Slot ────────────────────────────────── */
    animatePieceToSlot(piece, targetSlotIdx, boardDimension) {
      const el = document.getElementById(piece.id);
      if (!el) return;

      const bW = boardDimension / state.cols;
      const bH = boardDimension / state.rows;
      const targetR = Math.floor(targetSlotIdx / state.cols);
      const targetC = targetSlotIdx % state.cols;
      const targetLeft = targetC * bW - piece.padW;
      const targetTop  = targetR * bH - piece.padH;

      el.style.left = `${targetLeft}px`;
      el.style.top  = `${targetTop}px`;
      el.setAttribute('data-current-idx', targetSlotIdx);

      const isCorrect = piece.currentIdx === piece.correctIdx;
      el.classList.toggle('jigsaw-piece-correct', isCorrect);

      let badge = el.querySelector('.jigsaw-piece-badge');
      if (isCorrect) {
        if (!badge) {
          badge = document.createElement('div');
          badge.className = 'jigsaw-piece-badge';
          badge.textContent = '✓';
          el.appendChild(badge);
        }
      } else if (badge) {
        badge.remove();
      }
    },

    /* ── Update Selection Visuals ─────────────────────────────────────────── */
    updateSelectionState() {
      state.pieces.forEach(p => {
        const el = document.getElementById(p.id);
        if (!el) return;
        const isSelected = p.currentIdx === state.selectedIdx;
        el.classList.toggle('jigsaw-piece-lifted', isSelected);
      });
    },

    /* ── Give Hint (Highlight misplaced piece & destination) ──────────────── */
    giveHint(boardDimension) {
      if (!isSessionActive) return;
      state.hintsUsed++;
      playChime('hint');
      const isHi = getLang() === 'hi-IN';

      // Find first misplaced piece
      const wrongPiece = state.pieces.find(p => p.currentIdx !== p.correctIdx);
      if (!wrongPiece) return;

      const pieceEl = document.getElementById(wrongPiece.id);
      const targetSocket = document.getElementById(`socket-${wrongPiece.correctIdx}`);

      if (pieceEl) {
        pieceEl.classList.add('jigsaw-hint-glow');
        scheduleTimeout(() => pieceEl.classList.remove('jigsaw-hint-glow'), 2200);
      }
      if (targetSocket) {
        targetSocket.classList.add('jigsaw-socket-hint');
        scheduleTimeout(() => targetSocket.classList.remove('jigsaw-socket-hint'), 2200);
      }

      Voice.speak(
        isHi
          ? 'चमकता हुआ टुकड़ा अपनी सुनहरी जगह पर लगाएं।'
          : 'Move the highlighted piece to its glowing target slot.',
        getLang()
      );
    },

    /* ── Victory & Completion ─────────────────────────────────────────────── */
    handleVictory() {
      if (!isSessionActive) return;
      state.isProcessing = true;
      playChime('victory');

      const isHi = getLang() === 'hi-IN';
      const dur  = Date.now() - state.levelStartTime;
      const lbl  = getTodayPuzzle(state.level);
      const totalPieces = state.rows * state.cols;
      const incorrectMoves = Math.max(0, state.moves - totalPieces);
      const accuracyPct = Math.max(10, Math.min(100, Math.round((totalPieces / Math.max(state.moves, totalPieces)) * 100)));

      state.trials.push({
        level: state.level,
        gridSize: `${state.rows}×${state.cols}`,
        moves: state.moves,
        incorrectMoves: incorrectMoves,
        hintsUsed: state.hintsUsed || 0,
        accuracyPct: accuracyPct,
        duration: dur,
        correct: true
      });

      // Auto-save completed puzzle level immediately
      const currentMoves = state.trials.reduce((s, t) => s + t.moves, 0);
      const currentDur = state.trials.reduce((s, t) => s + t.duration, 0);
      const currentIncorrect = state.trials.reduce((s, t) => s + (t.incorrectMoves || 0), 0);
      const currentMaxLvl = Math.max(...state.trials.map(t => t.level), state.level);
      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(state.trials, {
          gridPuzzleMax: currentMaxLvl,
          gridPuzzleMoves: currentMoves,
          gridPuzzleIncorrect: currentIncorrect,
          gridPuzzleDuration: currentDur
        });
      }

      const frame = document.getElementById('jigsaw-board-frame');
      if (frame) frame.classList.add('jigsaw-board-victory');

      if (state.level < 3) {
        Voice.speak(
          isHi ? `शानदार! ${lbl.hi} पूरी हुई! अगले स्तर पर चलें।` : `Splendid! ${lbl.en} completed! Moving to next level.`,
          getLang()
        );
        scheduleTimeout(() => {
          if (frame) frame.classList.remove('jigsaw-board-victory');
          this.startLevel(state.level + 1);
        }, 2000);
      } else {
        Voice.speak(
          isHi ? 'बधाई हो! आपने सभी जिग्सॉ पहेलियां सफलतापूर्वक पूरी कर लीं!' : 'Congratulations! You solved all jigsaw puzzles beautifully!',
          getLang()
        );
        scheduleTimeout(() => this.renderResultsScreen(), 1600);
      }
    },

    /* ── Results Screen ──────────────────────────────────────────────────── */
    renderResultsScreen() {
      if (!isSessionActive) return;
      clearTrackedTimers();
      const activeScreen  = document.getElementById('game-active-screen');
      const resultsScreen = document.getElementById('game-results-screen');
      if (activeScreen) activeScreen.classList.add('hidden');
      if (!resultsScreen) return;
      resultsScreen.classList.remove('hidden');

      const totalMoves    = state.trials.reduce((s, t) => s + t.moves, 0);
      const totalDuration = state.trials.reduce((s, t) => s + t.duration, 0);
      const maxLevel      = Math.max(...state.trials.map(t => t.level), 3);

      const summary = {
        gridPuzzleMax: maxLevel,
        gridPuzzleMoves: totalMoves,
        gridPuzzleIncorrect: 0,
        gridPuzzleDuration: totalDuration
      };

      if (onSessionCompleteCallback) {
        onSessionCompleteCallback(state.trials, summary);
      }

      const btnRetry = document.getElementById('btn-results-retry');
      const btnMenu  = document.getElementById('btn-results-menu');
      if (btnRetry) btnRetry.onclick = () => {
        isSessionActive = true;
        sessionToken++;
        levelToken++;
        state.trials = [];
        resultsScreen.classList.add('hidden');
        if (activeScreen) activeScreen.classList.remove('hidden');
        this.startLevel(1);
      };
      if (btnMenu) btnMenu.onclick = () => {
        if (window.MindSpring && window.MindSpring.navigateToView) {
          window.MindSpring.navigateToView('view-home');
        } else {
          const exitBtn = document.getElementById('btn-leave-game');
          if (exitBtn) exitBtn.click();
        }
      };
    },

    exitAndSave() {
      this.cleanup();
      const maxLvl = state.trials.length > 0 ? Math.max(...state.trials.map(t => t.level)) : 0;
      const totalMoves = state.trials.reduce((s, t) => s + t.moves, 0);
      const totalDuration = state.trials.reduce((s, t) => s + t.duration, 0);
      const summary = {
        gridPuzzleMax: maxLvl,
        gridPuzzleMoves: totalMoves,
        gridPuzzleIncorrect: 0,
        gridPuzzleDuration: totalDuration
      };
      if (onSessionCompleteCallback && state.trials.length > 0) {
        onSessionCompleteCallback(state.trials, summary);
      }
      return { trials: state.trials, summary };
    },

    cleanup() {
      isSessionActive = false;
      sessionToken++;
      levelToken++;
      Voice.stopListening();
      Voice.cancel();
      this.stopVideoTutorial();
      clearTrackedTimers();
      state.isProcessing = false;
    }
  };

  window.MindSpring = window.MindSpring || {};
  window.MindSpring.GridPuzzle = GridPuzzle;

})(window);
